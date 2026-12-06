/**
 * Issue↔PR 关单判定与关联：ClosedEvent.closer、开发轨误关判定、reopen、GraphQL 建链。
 * 上游：deploy-tracker Planning webhook / sch1 建 PR。
 * 下游：api.github.com GraphQL + Octokit issues.update。
 * 不变量：关单权威是 GitHub closer，不是 PR 正文正则；开发轨合入 ≠ 产品 Done。
 */

import { FORBIDDEN_RELEASE_BASES, isDevTrackBase } from '../git/dev-track.js';
import { createIssueComment, ghFetch } from './client.js';
import { createOctokit, splitRepoFullName } from './octokit.js';

const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';

export type IssueCloseCloser =
    | {
          kind: 'pull_request';
          number: number;
          baseRefName: string;
          merged: boolean;
          url: string | null;
      }
    | {
          kind: 'commit';
          oid: string;
          message: string | null;
          url: string | null;
      }
    | { kind: 'none' };

export type FetchIssueCloseCloserResult =
    | { ok: true; closer: IssueCloseCloser }
    | { ok: false; reason: string };

const ISSUE_CLOSE_CLOSER_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) {
      timelineItems(itemTypes: [CLOSED_EVENT], last: 1) {
        nodes {
          ... on ClosedEvent {
            closer {
              __typename
              ... on PullRequest {
                number
                baseRefName
                merged
                url
              }
              ... on Commit {
                oid
                message
                url
              }
            }
          }
        }
      }
    }
  }
}`;

type CloserNode = {
    __typename?: string;
    number?: number;
    baseRefName?: string;
    merged?: boolean;
    url?: string | null;
    oid?: string;
    message?: string | null;
};

type CloserGraphqlBody = {
    data?: {
        repository?: {
            issue?: {
                timelineItems?: {
                    nodes?: Array<{ closer?: CloserNode | null } | null>;
                };
            } | null;
        } | null;
    };
    errors?: Array<{ message?: string }>;
};

function parseCloserNode(closer: CloserNode | null | undefined): IssueCloseCloser {
    if (!closer || typeof closer !== 'object') {
        return { kind: 'none' };
    }
    const typename = (closer.__typename ?? '').trim();
    if (typename === 'PullRequest') {
        const number = Number(closer.number);
        const baseRefName = (closer.baseRefName ?? '').trim();
        if (!Number.isFinite(number) || number <= 0 || !baseRefName) {
            return { kind: 'none' };
        }
        return {
            kind: 'pull_request',
            number,
            baseRefName,
            merged: closer.merged === true,
            url: closer.url?.trim() || null,
        };
    }
    if (typename === 'Commit') {
        const oid = (closer.oid ?? '').trim();
        if (!oid) {
            return { kind: 'none' };
        }
        return {
            kind: 'commit',
            oid,
            message: closer.message?.trim() || null,
            url: closer.url?.trim() || null,
        };
    }
    return { kind: 'none' };
}

/**
 * 读 Issue 最近一次 CLOSED_EVENT 的 closer（PR / Commit / none）。
 * GraphQL 失败返回 ok:false；issue 无 closed event 视为 closer none。
 */
export async function fetchIssueCloseCloser(
    token: string,
    repo: string,
    issueNumber: number,
): Promise<FetchIssueCloseCloserResult> {
    const { owner, repo: name } = splitRepoFullName(repo);
    if (!Number.isFinite(issueNumber) || issueNumber <= 0) {
        return { ok: false, reason: 'invalid_issue_number' };
    }
    let resp: Response;
    try {
        resp = await ghFetch(token, GITHUB_GRAPHQL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: ISSUE_CLOSE_CLOSER_QUERY,
                variables: { owner, name, number: issueNumber },
            }),
        });
    } catch {
        return { ok: false, reason: 'github_unreachable' };
    }
    const text = await resp.text();
    if (!resp.ok) {
        return { ok: false, reason: `http_${resp.status}:${text.slice(0, 200)}` };
    }
    let json: CloserGraphqlBody;
    try {
        json = JSON.parse(text) as CloserGraphqlBody;
    } catch {
        return { ok: false, reason: 'invalid_json' };
    }
    if (json.errors?.length) {
        return {
            ok: false,
            reason: `graphql:${json.errors
                .map((e) => e.message ?? '')
                .join('; ')
                .slice(0, 200)}`,
        };
    }
    const nodes = json.data?.repository?.issue?.timelineItems?.nodes ?? [];
    const last = nodes.length > 0 ? nodes[nodes.length - 1] : null;
    return { ok: true, closer: parseCloserNode(last?.closer ?? null) };
}

export type PrematureDevTrackAutoCloseInput = {
    closer: IssueCloseCloser;
    /** 仓库当前 default_branch（常为开发轨 `dev_*`） */
    defaultBranch: string | null | undefined;
    /** GitHub `issue.state_reason`；`not_planned` 一律不当 premature */
    stateReason?: string | null;
};

/**
 * 开发轨合入导致的自动关单：default 是开发轨，且 closer 是合入该 default 的 PR，
 * 或 commit 关键字关单（合入 default 的常见形态）。人关 / master|main 合入不算。
 */
export function isPrematureDevTrackAutoClose(input: PrematureDevTrackAutoCloseInput): boolean {
    const reason = (input.stateReason ?? '').trim().toLowerCase();
    if (reason === 'not_planned') {
        return false;
    }
    const defaultBranch = (input.defaultBranch ?? '').trim();
    if (!defaultBranch || !isDevTrackBase(defaultBranch)) {
        return false;
    }
    const { closer } = input;
    if (closer.kind === 'pull_request') {
        const base = closer.baseRefName.trim();
        if (FORBIDDEN_RELEASE_BASES.has(base.toLowerCase())) {
            return false;
        }
        return closer.merged && base === defaultBranch && isDevTrackBase(base);
    }
    if (closer.kind === 'commit') {
        // Commit Closes 合入 default 时 GitHub 关单；default 已确认是开发轨
        return true;
    }
    return false;
}

export type ReopenIssueResult = { ok: true; alreadyOpen?: boolean } | { ok: false; reason: string };

/** 将 Issue 重新打开（幂等：已 open 视为成功）。 */
export async function reopenIssue(
    token: string,
    repo: string,
    issueNumber: number,
): Promise<ReopenIssueResult> {
    try {
        const { owner, repo: name } = splitRepoFullName(repo);
        const octokit = createOctokit(token, { retryWrite: true });
        const { data } = await octokit.rest.issues.update({
            owner,
            repo: name,
            issue_number: issueNumber,
            state: 'open',
        });
        return { ok: true, alreadyOpen: data.state === 'open' };
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return { ok: false, reason: msg.slice(0, 200) };
    }
}

const ADD_CLOSE_ISSUE_REFERENCES_MUTATION = `
mutation($issueId: ID!, $pullRequestIds: [ID!]!) {
  addCloseIssueReferences(input: { issueId: $issueId, pullRequestIds: $pullRequestIds }) {
    issue { id }
  }
}`;

const NODE_IDS_QUERY = `
query($owner: String!, $name: String!, $issueNumber: Int!, $prNumber: Int!) {
  repository(owner: $owner, name: $name) {
    issue(number: $issueNumber) { id }
    pullRequest(number: $prNumber) { id }
  }
}`;

export type AddCloseIssueReferencesResult = { ok: true } | { ok: false; reason: string };

/**
 * 用 GraphQL 把 PR 挂到 Issue 的 closing references（Development 链接），不依赖正文关键字。
 * 失败返回 reason；调用方勿阻断开 PR。
 */
export async function addCloseIssueReferences(
    token: string,
    repo: string,
    opts: { issueNumber: number; pullNumber: number },
): Promise<AddCloseIssueReferencesResult> {
    const { owner, repo: name } = splitRepoFullName(repo);
    const issueNumber = opts.issueNumber;
    const pullNumber = opts.pullNumber;
    if (
        !Number.isFinite(issueNumber) ||
        issueNumber <= 0 ||
        !Number.isFinite(pullNumber) ||
        pullNumber <= 0
    ) {
        return { ok: false, reason: 'invalid_numbers' };
    }

    let idsResp: Response;
    try {
        idsResp = await ghFetch(token, GITHUB_GRAPHQL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: NODE_IDS_QUERY,
                variables: { owner, name, issueNumber, prNumber: pullNumber },
            }),
        });
    } catch {
        return { ok: false, reason: 'github_unreachable' };
    }
    const idsText = await idsResp.text();
    if (!idsResp.ok) {
        return { ok: false, reason: `http_${idsResp.status}:${idsText.slice(0, 160)}` };
    }
    let idsJson: {
        data?: {
            repository?: {
                issue?: { id?: string } | null;
                pullRequest?: { id?: string } | null;
            } | null;
        };
        errors?: Array<{ message?: string }>;
    };
    try {
        idsJson = JSON.parse(idsText) as typeof idsJson;
    } catch {
        return { ok: false, reason: 'invalid_json' };
    }
    if (idsJson.errors?.length) {
        return {
            ok: false,
            reason: `graphql:${idsJson.errors
                .map((e) => e.message ?? '')
                .join('; ')
                .slice(0, 160)}`,
        };
    }
    const issueId = idsJson.data?.repository?.issue?.id?.trim();
    const pullRequestId = idsJson.data?.repository?.pullRequest?.id?.trim();
    if (!issueId || !pullRequestId) {
        return { ok: false, reason: 'missing_node_ids' };
    }

    let mutResp: Response;
    try {
        mutResp = await ghFetch(token, GITHUB_GRAPHQL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: ADD_CLOSE_ISSUE_REFERENCES_MUTATION,
                variables: { issueId, pullRequestIds: [pullRequestId] },
            }),
        });
    } catch {
        return { ok: false, reason: 'github_unreachable' };
    }
    const mutText = await mutResp.text();
    if (!mutResp.ok) {
        return { ok: false, reason: `http_${mutResp.status}:${mutText.slice(0, 160)}` };
    }
    let mutJson: { errors?: Array<{ message?: string }> };
    try {
        mutJson = JSON.parse(mutText) as typeof mutJson;
    } catch {
        return { ok: false, reason: 'invalid_json' };
    }
    if (mutJson.errors?.length) {
        const msg = mutJson.errors.map((e) => e.message ?? '').join('; ');
        const lower = msg.toLowerCase();
        // 已关联视为成功
        if (lower.includes('already') || lower.includes('duplicate')) {
            return { ok: true };
        }
        return { ok: false, reason: `graphql:${msg.slice(0, 160)}` };
    }
    return { ok: true };
}

/** 开发轨误关 reopen 后的 Issue 评论正文（GFM）。 */
export function formatPrematureDevTrackReopenComment(opts: {
    defaultBranch: string;
    closer: IssueCloseCloser;
}): string {
    const closerLine =
        opts.closer.kind === 'pull_request'
            ? `closer=PR #${opts.closer.number} base=\`${opts.closer.baseRefName}\``
            : opts.closer.kind === 'commit'
              ? `closer=commit \`${opts.closer.oid.slice(0, 12)}\``
              : 'closer=none';
    return [
        '<!-- planning-premature-close-reopen -->',
        '### Agent 补充：开发轨合入 ≠ Done',
        '',
        `GitHub 因合入 default（\`${opts.defaultBranch}\`）自动关闭了本 Issue（${closerLine}）。`,
        '产品完成应等 LIVE / 人工确认；已 reopen。请勿在开发轨合入时把 Issue/Linear 标 Done。',
    ].join('\n');
}

/**
 * reopen + 评论；评论失败不回滚 reopen。
 */
export async function reopenPrematureDevTrackClosedIssue(
    token: string,
    repo: string,
    issueNumber: number,
    opts: { defaultBranch: string; closer: IssueCloseCloser },
): Promise<{ ok: true; commentPosted: boolean } | { ok: false; reason: string }> {
    const reopened = await reopenIssue(token, repo, issueNumber);
    if (!reopened.ok) {
        return { ok: false, reason: reopened.reason };
    }
    const body = formatPrematureDevTrackReopenComment(opts);
    const commentId = await createIssueComment(token, repo, issueNumber, body);
    return { ok: true, commentPosted: commentId != null };
}
