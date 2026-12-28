/**
 * 探测仓库文件 blob sha：缺文件时 GraphQL 仍 HTTP 200、object 为 null。
 * 上游：upsertRepoFile、uploadIssueAttachment Contents 回退。
 * 下游：api.github.com GraphQL。
 * 不变量：只把 object:null 当成缺失；repository:null / 非 Blob / 传输失败一律 ok:false，禁止盲 PUT。
 */
import { ghFetchWithRetry } from './client.js';
import { splitRepoFullName } from './octokit.js';

const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';

const PROBE_REPO_FILE_SHA_QUERY = `
query($owner: String!, $name: String!, $expression: String!) {
  repository(owner: $owner, name: $name) {
    object(expression: $expression) {
      __typename
      ... on Blob {
        oid
      }
    }
  }
}
`;

export type ProbeRepoFileShaResult = { ok: true; sha: string | null } | { ok: false };

function normalizeRepoPath(path: string): string | null {
    const trimmed = path.trim().replace(/^\/+/, '');
    return trimmed ? trimmed : null;
}

/**
 * 读取 `ref:path` 的 blob oid（即 Contents API 的 sha）。
 * 文件不存在返回 `{ ok: true, sha: null }`；不可判定返回 `{ ok: false }`。
 */
export async function probeRepoFileSha(
    token: string,
    repo: string,
    path: string,
    ref: string,
): Promise<ProbeRepoFileShaResult> {
    const normalizedPath = normalizeRepoPath(path);
    const normalizedRef = ref.trim();
    if (!normalizedPath || !normalizedRef) {
        return { ok: false };
    }

    let owner: string;
    let name: string;
    try {
        ({ owner, repo: name } = splitRepoFullName(repo));
    } catch {
        return { ok: false };
    }

    // GraphQL 查询走 POST，但仍是幂等读；retryWrite 让 429/5xx 与原先 Octokit GET 一样退避
    const resp = await ghFetchWithRetry(token, GITHUB_GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            query: PROBE_REPO_FILE_SHA_QUERY,
            variables: {
                owner,
                name,
                expression: `${normalizedRef}:${normalizedPath}`,
            },
        }),
        retryWrite: true,
    });
    if (!resp?.ok) {
        return { ok: false };
    }

    let body: {
        data?: {
            repository?: {
                object?: { __typename?: string; oid?: string } | null;
            } | null;
        };
        errors?: Array<{ message?: string }>;
    };
    try {
        body = (await resp.json()) as typeof body;
    } catch {
        return { ok: false };
    }
    if (body.errors && body.errors.length > 0) {
        return { ok: false };
    }

    const repository = body.data?.repository;
    if (repository == null) {
        return { ok: false };
    }

    const object = repository.object;
    if (object == null) {
        return { ok: true, sha: null };
    }
    if (object.__typename !== 'Blob') {
        return { ok: false };
    }
    const sha = object.oid?.trim();
    if (!sha) {
        return { ok: false };
    }
    return { ok: true, sha };
}
