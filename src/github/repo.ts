/**
 * GitHub 仓库操作：建分支、upsert 文件、建/合 PR、搜索 Issue（provider B 自托管执行用）。
 * 上游：sch1（selfhosted provider / 可配置自动合入）、deploy-tracker。
 * 下游：Octokit REST（api.github.com）；GraphQL markReady 仍走 ghFetch。
 * 不变量：token 由调用方传入（PAT 或 App installation token）；建分支/建 PR 幂等
 * （422 已存在视为成功并回查既有资源）；文件内容 base64 UTF-8。
 */
import { ghFetch } from './client.js';
import { createOctokit, splitRepoFullName } from './octokit.js';

function toBase64Utf8(content: string): string {
    const bytes = new TextEncoder().encode(content);
    let binary = '';
    for (const b of bytes) {
        binary += String.fromCharCode(b);
    }
    return btoa(binary);
}

function httpStatus(error: unknown): number | undefined {
    if (error && typeof error === 'object' && 'status' in error) {
        const s = (error as { status?: unknown }).status;
        return typeof s === 'number' ? s : undefined;
    }
    return undefined;
}

function errorMessage(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
        const m = (error as { message?: unknown }).message;
        if (typeof m === 'string') {
            return m;
        }
    }
    return error instanceof Error ? error.message : String(error);
}

export async function getDefaultBranch(token: string, repo: string): Promise<string | null> {
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        const { data } = await octokit.rest.repos.get({ owner, repo: name });
        return data.default_branch ?? null;
    } catch {
        return null;
    }
}

export async function getBranchHeadSha(
    token: string,
    repo: string,
    branch: string,
): Promise<string | null> {
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        const { data } = await octokit.rest.git.getRef({
            owner,
            repo: name,
            ref: `heads/${branch}`,
        });
        return data.object?.sha ?? null;
    } catch {
        return null;
    }
}

/** 建分支（基于 fromSha）；已存在（422）视为成功 */
export async function createBranch(
    token: string,
    repo: string,
    branch: string,
    fromSha: string,
): Promise<boolean> {
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        await octokit.rest.git.createRef({
            owner,
            repo: name,
            ref: `refs/heads/${branch}`,
            sha: fromSha,
        });
        return true;
    } catch (error) {
        return httpStatus(error) === 422;
    }
}

/** upsert 单个文件：已存在则带 sha 更新（幂等） */
export async function upsertRepoFile(
    token: string,
    repo: string,
    path: string,
    content: string,
    message: string,
    branch: string,
): Promise<boolean> {
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        let existingSha: string | undefined;
        try {
            const existing = await octokit.rest.repos.getContent({
                owner,
                repo: name,
                path,
                ref: branch,
            });
            if (!Array.isArray(existing.data) && 'sha' in existing.data) {
                existingSha = existing.data.sha;
            }
        } catch {
            // 不存在则新建
        }
        await octokit.rest.repos.createOrUpdateFileContents({
            owner,
            repo: name,
            path,
            message,
            content: toBase64Utf8(content),
            branch,
            ...(existingSha ? { sha: existingSha } : {}),
        });
        return true;
    } catch {
        return false;
    }
}

export interface NewPullRequest {
    title: string;
    head: string;
    base: string;
    body: string;
}

export type PullMergeMethod = 'merge' | 'squash' | 'rebase';

/** merge-async 的 merge_action（GitHub stacked / merge queue） */
export type PullMergeAction = 'default' | 'direct_merge' | 'merge_queue';

export type AsyncMergeStatus = 'pending' | 'merged' | 'enqueued' | 'failed';

/** GET pull 返回的 stack 摘要（非栈 PR 为 null） */
export interface PullRequestStackInfo {
    id: number;
    number: number;
    size: number;
    /** 1 = 栈底（最靠近 base） */
    position: number;
}

export interface MergePullRequestInput {
    mergeMethod?: PullMergeMethod;
    commitTitle?: string;
    commitMessage?: string;
}

export interface MergePullRequestAsyncInput extends MergePullRequestInput {
    /** 期望的 head SHA；后台合入时若分支前移则取消 */
    sha?: string;
    mergeAction?: PullMergeAction;
    bypassRules?: boolean;
}

export interface MergePullRequestResult {
    ok: boolean;
    merged?: boolean;
    sha?: string;
    error?: string;
    /** 临时不可合（如 required checks）可稍后重试；冲突等永久失败为 false */
    retryable?: boolean;
    /**
     * 同步端点拒合栈 PR（须改走 merge-async）。
     * @see https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request
     */
    stackedMergeForbidden?: boolean;
}

export interface MergePullRequestAsyncResult {
    ok: boolean;
    /** pending | merged | enqueued | failed */
    status?: AsyncMergeStatus;
    uuid?: string;
    sha?: string;
    merged?: boolean;
    enqueued?: boolean;
    error?: string;
    /** 400 未就绪 / 确定性失败为 false；5xx/网络为 true */
    retryable?: boolean;
    /** GET 结果超过 24h 已过期（404）；不等于合入失败，调用方应再 GET PR */
    expired?: boolean;
}

const STACKED_MERGE_SYNC_FORBIDDEN =
    'Merging stacked PRs via this endpoint is not supported. Use the asynchronous merge endpoint instead.';

/** 同步 PUT /merge 或 GraphQL 对栈 PR 的 403 文案 */
export function isStackedMergeSyncForbidden(error: string | null | undefined): boolean {
    if (!error?.trim()) {
        return false;
    }
    const lower = error.toLowerCase();
    return (
        lower.includes('merging stacked prs via this endpoint is not supported') ||
        lower.includes('must be merged using the asynchronous merge') ||
        lower.includes('use the asynchronous merge endpoint')
    );
}

function asAsyncMergeStatus(raw: unknown): AsyncMergeStatus | undefined {
    if (raw === 'pending' || raw === 'merged' || raw === 'enqueued' || raw === 'failed') {
        return raw;
    }
    return undefined;
}

function parseAsyncMergeDetails(data: unknown): {
    status?: AsyncMergeStatus;
    uuid?: string;
    sha?: string;
    message?: string;
} {
    if (!data || typeof data !== 'object') {
        return {};
    }
    const body = data as {
        status?: unknown;
        details?: {
            uuid?: unknown;
            sha?: unknown;
            message?: unknown;
            merge_commit_oid?: unknown;
        };
    };
    const status = asAsyncMergeStatus(body.status);
    const details = body.details ?? {};
    const uuid = typeof details.uuid === 'string' ? details.uuid.trim() : undefined;
    const shaRaw =
        typeof details.sha === 'string'
            ? details.sha
            : typeof details.merge_commit_oid === 'string'
              ? details.merge_commit_oid
              : undefined;
    const sha = shaRaw?.trim() || undefined;
    const message = typeof details.message === 'string' ? details.message.trim() : undefined;
    return { status, uuid, sha, message };
}

/**
 * 从 pulls.get 原始 body 解析 stack（非栈为 null）。
 * GitHub：合中间层会连带所有 open downstack。
 */
export function parsePullRequestStack(data: unknown): PullRequestStackInfo | null {
    if (!data || typeof data !== 'object') {
        return null;
    }
    const stack = (data as { stack?: unknown }).stack;
    if (!stack || typeof stack !== 'object') {
        return null;
    }
    const s = stack as {
        id?: unknown;
        number?: unknown;
        size?: unknown;
        position?: unknown;
    };
    const id = typeof s.id === 'number' ? s.id : Number(s.id);
    const number = typeof s.number === 'number' ? s.number : Number(s.number);
    const size = typeof s.size === 'number' ? s.size : Number(s.size);
    const position = typeof s.position === 'number' ? s.position : Number(s.position);
    if (
        !Number.isFinite(id) ||
        !Number.isFinite(number) ||
        !Number.isFinite(size) ||
        !Number.isFinite(position) ||
        position < 1
    ) {
        return null;
    }
    return { id, number, size, position };
}

/** 合入 PR（PUT .../pulls/{n}/merge）；已合入视为幂等成功。栈 PR 须用 mergePullRequestAsync。 */
export async function mergePullRequest(
    token: string,
    repo: string,
    pullNumber: number,
    input: MergePullRequestInput = {},
): Promise<MergePullRequestResult> {
    const method = input.mergeMethod ?? 'squash';
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        const { data } = await octokit.rest.pulls.merge({
            owner,
            repo: name,
            pull_number: pullNumber,
            merge_method: method,
            ...(input.commitTitle?.trim() ? { commit_title: input.commitTitle.trim() } : {}),
            ...(input.commitMessage?.trim() ? { commit_message: input.commitMessage.trim() } : {}),
        });
        if (!data.merged) {
            return {
                ok: false,
                merged: false,
                error: data.message?.trim() || 'merge returned merged=false',
                retryable: true,
            };
        }
        return { ok: true, merged: true, sha: data.sha };
    } catch (error) {
        const status = httpStatus(error);
        const snippet = errorMessage(error).slice(0, 300);
        if (status === 403 && isStackedMergeSyncForbidden(snippet)) {
            return {
                ok: false,
                error: `合入失败: 403 ${snippet || STACKED_MERGE_SYNC_FORBIDDEN}`,
                retryable: false,
                stackedMergeForbidden: true,
            };
        }
        if (status === 405 || status === 409) {
            const lower = snippet.toLowerCase();
            const conflict =
                lower.includes('conflict') ||
                lower.includes('dirty') ||
                lower.includes('not mergeable');
            return {
                ok: false,
                error: `合入失败: ${status} ${snippet}`,
                retryable: !conflict,
            };
        }
        if (status === 422) {
            const lower = snippet.toLowerCase();
            if (lower.includes('already merged') || lower.includes('pull request is not open')) {
                return { ok: true, merged: true };
            }
            return {
                ok: false,
                error: `合入失败: ${status} ${snippet}`,
                retryable: lower.includes('required') || lower.includes('status'),
            };
        }
        return {
            ok: false,
            error: `合入失败: ${status ?? 'network'} ${snippet}`,
            retryable: status == null || status >= 500,
        };
    }
}

/**
 * 异步合入（PUT .../merge-async）。栈 PR / merge queue 的唯一支持路径。
 * 202 → 用 uuid 调 getMergePullRequestAsync；409 → 复用已有 uuid，禁止再提交。
 * @see https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request-asynchronously
 */
export async function mergePullRequestAsync(
    token: string,
    repo: string,
    pullNumber: number,
    input: MergePullRequestAsyncInput = {},
): Promise<MergePullRequestAsyncResult> {
    const method = input.mergeMethod ?? 'squash';
    const mergeAction = input.mergeAction ?? 'direct_merge';
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        const { status, data } = await octokit.request(
            'PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge-async',
            {
                owner,
                repo: name,
                pull_number: pullNumber,
                merge_method: method,
                merge_action: mergeAction,
                ...(input.sha?.trim() ? { sha: input.sha.trim() } : {}),
                ...(input.commitTitle?.trim() ? { commit_title: input.commitTitle.trim() } : {}),
                ...(input.commitMessage?.trim()
                    ? { commit_message: input.commitMessage.trim() }
                    : {}),
                ...(input.bypassRules === true ? { bypass_rules: true } : {}),
            },
        );
        const parsed = parseAsyncMergeDetails(data);
        if (status === 200) {
            if (parsed.status === 'merged' || parsed.sha) {
                return {
                    ok: true,
                    status: 'merged',
                    merged: true,
                    sha: parsed.sha,
                    uuid: parsed.uuid,
                };
            }
            if (parsed.status === 'enqueued') {
                return {
                    ok: true,
                    status: 'enqueued',
                    enqueued: true,
                    uuid: parsed.uuid,
                };
            }
            // 200 且无明确 status：按已合入处理（平台可能只回 details）
            return {
                ok: true,
                status: 'merged',
                merged: true,
                sha: parsed.sha,
                uuid: parsed.uuid,
            };
        }
        // 202 Accepted
        return {
            ok: true,
            status: parsed.status ?? 'pending',
            uuid: parsed.uuid,
        };
    } catch (error) {
        const status = httpStatus(error);
        const snippet = errorMessage(error).slice(0, 300);
        if (status === 409) {
            // 已有 pending 请求：从 response data 取 uuid
            const data =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: unknown } }).response?.data
                    : undefined;
            const parsed = parseAsyncMergeDetails(data);
            if (parsed.uuid) {
                return {
                    ok: true,
                    status: parsed.status ?? 'pending',
                    uuid: parsed.uuid,
                };
            }
            return {
                ok: false,
                error: `合入失败: 409 ${snippet}`,
                retryable: false,
            };
        }
        if (status === 400 || status === 422) {
            return {
                ok: false,
                error: `合入失败: ${status} ${snippet}`,
                retryable: false,
            };
        }
        if (status === 403) {
            return {
                ok: false,
                error: `合入失败: 403 ${snippet}`,
                retryable: false,
            };
        }
        return {
            ok: false,
            error: `合入失败: ${status ?? 'network'} ${snippet}`,
            retryable: status == null || status >= 500,
        };
    }
}

/**
 * 查询异步合入结果（GET .../merge-async/{uuid}）。
 * 24h 后 404 → expired=true，调用方应再 GET PR merged，勿当合入失败。
 */
export async function getMergePullRequestAsync(
    token: string,
    repo: string,
    pullNumber: number,
    uuid: string,
): Promise<MergePullRequestAsyncResult> {
    const id = uuid.trim();
    if (!id) {
        return { ok: false, error: 'merge-async uuid 为空', retryable: false };
    }
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token);
        const { data } = await octokit.request(
            'GET /repos/{owner}/{repo}/pulls/{pull_number}/merge-async/{uuid}',
            {
                owner,
                repo: name,
                pull_number: pullNumber,
                uuid: id,
            },
        );
        const parsed = parseAsyncMergeDetails(data);
        const status = parsed.status ?? 'pending';
        if (status === 'merged') {
            return {
                ok: true,
                status: 'merged',
                merged: true,
                sha: parsed.sha,
                uuid: parsed.uuid ?? id,
            };
        }
        if (status === 'enqueued') {
            return {
                ok: true,
                status: 'enqueued',
                enqueued: true,
                uuid: parsed.uuid ?? id,
            };
        }
        if (status === 'failed') {
            return {
                ok: false,
                status: 'failed',
                uuid: parsed.uuid ?? id,
                error: parsed.message || 'merge-async failed',
                retryable: false,
            };
        }
        return {
            ok: true,
            status: 'pending',
            uuid: parsed.uuid ?? id,
        };
    } catch (error) {
        const status = httpStatus(error);
        const snippet = errorMessage(error).slice(0, 300);
        if (status === 404) {
            return {
                ok: false,
                expired: true,
                error: `合入结果已过期或不存在: 404 ${snippet}`,
                retryable: false,
            };
        }
        return {
            ok: false,
            error: `合入查询失败: ${status ?? 'network'} ${snippet}`,
            retryable: status == null || status >= 500,
        };
    }
}

/** 建 PR；已存在（422）回查同 head 的开放 PR 返回其 url */
export async function createPullRequest(
    token: string,
    repo: string,
    input: NewPullRequest,
): Promise<{ ok: boolean; prUrl?: string; prNumber?: number; error?: string }> {
    const { owner, repo: name } = splitRepoFullName(repo);
    const octokit = createOctokit(token);
    try {
        const { data } = await octokit.rest.pulls.create({
            owner,
            repo: name,
            title: input.title,
            head: input.head,
            base: input.base,
            body: input.body,
        });
        return { ok: true, prUrl: data.html_url, prNumber: data.number };
    } catch (error) {
        if (httpStatus(error) === 422) {
            try {
                // head 格式为 user:ref-name（非 owner/repo:branch）
                const existing = await octokit.rest.pulls.list({
                    owner,
                    repo: name,
                    head: `${owner}:${input.head}`,
                    state: 'open',
                });
                const existingPr = existing.data[0];
                if (existingPr?.html_url) {
                    return { ok: true, prUrl: existingPr.html_url, prNumber: existingPr.number };
                }
            } catch {
                // fall through
            }
            return { ok: false, error: 'PR 已存在但回查失败' };
        }
        const text = errorMessage(error);
        return {
            ok: false,
            error: `创建 PR 失败: ${httpStatus(error) ?? 'network'} ${text.slice(0, 200)}`,
        };
    }
}

export interface GitHubPullRef {
    repo: string;
    number: number;
}

/**
 * 解析 GitHub PR URL（html_url）。
 * `fallbackRepo` 仅在 path 缺 owner/repo 时使用（罕见）。
 */
export function parseGitHubPullRef(prUrl: string, fallbackRepo?: string): GitHubPullRef | null {
    const raw = prUrl.trim();
    if (!raw) {
        return null;
    }
    let pathname: string;
    try {
        pathname = new URL(raw).pathname;
    } catch {
        return null;
    }
    const m = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:\/|$)/i.exec(pathname);
    if (m) {
        return { repo: `${m[1]}/${m[2]}`, number: Number(m[3]) };
    }
    const numOnly = /^\/pull\/(\d+)(?:\/|$)/i.exec(pathname);
    if (numOnly && fallbackRepo?.trim()) {
        const repo = fallbackRepo.trim();
        if (/^[^/]+\/[^/]+$/.test(repo)) {
            return { repo, number: Number(numOnly[1]) };
        }
    }
    return null;
}

const MARK_PR_READY_GQL = `mutation MarkPullRequestReadyForReview($pullRequestId: ID!) {
  markPullRequestReadyForReview(input: { pullRequestId: $pullRequestId }) {
    pullRequest { isDraft }
  }
}`;

/**
 * 将 draft PR 标为 Ready for review（GraphQL；REST ready_for_review 对部分 App/权限会 404）。
 * 已是非 draft 视为幂等成功（alreadyReady）。
 */
export async function markPullRequestReadyForReview(
    token: string,
    repo: string,
    pullNumber: number,
): Promise<{ ok: boolean; alreadyReady?: boolean; error?: string }> {
    const { owner, repo: name } = splitRepoFullName(repo);
    const octokit = createOctokit(token);
    let nodeId: string | undefined;
    let draft: boolean | undefined;
    try {
        const { data: pull } = await octokit.rest.pulls.get({
            owner,
            repo: name,
            pull_number: pullNumber,
        });
        draft = pull.draft;
        nodeId = pull.node_id?.trim();
    } catch (error) {
        return {
            ok: false,
            error: `pulls.get 失败: ${httpStatus(error) ?? 'network'} ${errorMessage(error).slice(0, 200)}`,
        };
    }
    if (!draft) {
        return { ok: true, alreadyReady: true };
    }
    if (!nodeId) {
        return { ok: false, error: 'pull 缺少 node_id，无法 GraphQL 转正' };
    }

    // GraphQL 非 REST plugin 覆盖；保留 ghFetch
    const gqlResp = await ghFetch(token, 'https://api.github.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            query: MARK_PR_READY_GQL,
            variables: { pullRequestId: nodeId },
        }),
    });
    if (!gqlResp.ok) {
        const text = await gqlResp.text();
        return {
            ok: false,
            error: `graphql 失败: ${gqlResp.status} ${text.slice(0, 200)}`,
        };
    }
    const gqlBody = (await gqlResp.json()) as {
        data?: { markPullRequestReadyForReview?: { pullRequest?: { isDraft?: boolean } } };
        errors?: Array<{ message?: string }>;
    };
    const gqlErrors = gqlBody.errors?.map((e) => e.message).filter(Boolean);
    if (gqlErrors && gqlErrors.length > 0) {
        const msg = gqlErrors.join('; ');
        const lower = msg.toLowerCase();
        if (lower.includes('not a draft') || lower.includes('already')) {
            return { ok: true, alreadyReady: true };
        }
        return { ok: false, error: `graphql: ${msg.slice(0, 200)}` };
    }
    const stillDraft = gqlBody.data?.markPullRequestReadyForReview?.pullRequest?.isDraft;
    if (stillDraft === true) {
        return { ok: false, error: 'graphql 成功但 PR 仍为 draft' };
    }
    return { ok: true };
}

export interface SearchedIssue {
    repo: string;
    number: number;
    title: string;
    state: string;
    htmlUrl?: string;
}

/** 搜索 Issue（漏网对账用；query 同 GitHub search 语法） */
export async function searchIssues(
    token: string,
    query: string,
    limit = 20,
): Promise<SearchedIssue[]> {
    try {
        const octokit = createOctokit(token);
        const { data } = await octokit.rest.search.issuesAndPullRequests({
            q: query,
            per_page: limit,
        });
        return (data.items ?? []).map((item) => ({
            repo: (item.repository_url ?? '').replace('https://api.github.com/repos/', ''),
            number: item.number,
            title: item.title,
            state: item.state,
            htmlUrl: item.html_url,
        }));
    } catch {
        return [];
    }
}
