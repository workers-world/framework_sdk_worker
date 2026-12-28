import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createBranch,
    createPullRequest,
    getBranchHeadSha,
    getDefaultBranch,
    getMergePullRequestAsync,
    isStackedMergeSyncForbidden,
    mergePullRequest,
    mergePullRequestAsync,
    parsePullRequestStack,
    searchIssues,
    upsertRepoFile,
} from '../../src/github/repo.js';

const TOKEN = 'tok';
const REPO = 'org/app';

function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });
}

describe('github/repo', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('getDefaultBranch returns branch or null', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ default_branch: 'master' })),
        );
        await expect(getDefaultBranch(TOKEN, REPO)).resolves.toBe('master');

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({}, 404)),
        );
        await expect(getDefaultBranch(TOKEN, REPO)).resolves.toBeNull();

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({})),
        );
        await expect(getDefaultBranch(TOKEN, REPO)).resolves.toBeNull();
    });

    it('getBranchHeadSha returns sha or null', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ object: { sha: 'abc' } })),
        );
        await expect(getBranchHeadSha(TOKEN, REPO, 'feat')).resolves.toBe('abc');

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({}, 404)),
        );
        await expect(getBranchHeadSha(TOKEN, REPO, 'feat')).resolves.toBeNull();

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ object: {} })),
        );
        await expect(getBranchHeadSha(TOKEN, REPO, 'feat')).resolves.toBeNull();
    });

    it('createBranch treats 201 and 422 as success', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({}, 201)),
        );
        await expect(createBranch(TOKEN, REPO, 'feat', 'sha')).resolves.toBe(true);

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ message: 'exists' }, 422)),
        );
        await expect(createBranch(TOKEN, REPO, 'feat', 'sha')).resolves.toBe(true);

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({}, 500)),
        );
        await expect(createBranch(TOKEN, REPO, 'feat', 'sha')).resolves.toBe(false);
    });

    it('upsertRepoFile creates without sha then updates with sha', async () => {
        const calls: Array<{ url: string; init?: RequestInit }> = [];
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string, init?: RequestInit) => {
                calls.push({ url, init });
                if (String(url).includes('/graphql')) {
                    return json({ data: { repository: { object: null } } });
                }
                return json({}, 200);
            }),
        );
        await expect(
            upsertRepoFile(TOKEN, REPO, 'a.md', 'hello 你好', 'msg', 'feat'),
        ).resolves.toBe(true);
        expect(calls.some((c) => c.url.includes('/contents/') && c.init?.method !== 'PUT')).toBe(
            false,
        );
        const putCall = calls.find(
            (c) => c.url.includes('/contents/') && (c.init?.method ?? '').toUpperCase() === 'PUT',
        );
        const putBody = JSON.parse(String(putCall?.init?.body)) as {
            content: string;
            sha?: string;
        };
        expect(putBody.sha).toBeUndefined();
        expect(putBody.content.length).toBeGreaterThan(0);

        calls.length = 0;
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string, init?: RequestInit) => {
                calls.push({ url, init });
                if (String(url).includes('/graphql')) {
                    return json({
                        data: { repository: { object: { __typename: 'Blob', oid: 'old' } } },
                    });
                }
                return json({}, 200);
            }),
        );
        await expect(upsertRepoFile(TOKEN, REPO, 'a.md', 'x', 'msg', 'feat')).resolves.toBe(true);
        const updateCall = calls.find(
            (c) => c.url.includes('/contents/') && (c.init?.method ?? '').toUpperCase() === 'PUT',
        );
        const update = JSON.parse(String(updateCall?.init?.body)) as { sha?: string };
        expect(update.sha).toBe('old');
    });

    it('upsertRepoFile returns false when sha probe fails', async () => {
        const spy = vi.fn(async (url: string) => {
            if (String(url).includes('/graphql')) {
                return json({ message: 'forbidden' }, 403);
            }
            return json({}, 200);
        });
        vi.stubGlobal('fetch', spy);
        await expect(upsertRepoFile(TOKEN, REPO, 'a.md', 'x', 'msg', 'feat')).resolves.toBe(false);
        expect(spy.mock.calls.some((c) => String(c[0]).includes('/contents/'))).toBe(false);
    });

    it('createPullRequest returns html_url on success', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ html_url: 'https://github.com/o/r/pull/1' }, 201)),
        );
        await expect(
            createPullRequest(TOKEN, REPO, {
                title: 't',
                head: 'feat',
                base: 'master',
                body: 'b',
            }),
        ).resolves.toEqual({ ok: true, prUrl: 'https://github.com/o/r/pull/1' });
    });

    it('createPullRequest recovers existing open PR on 422', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string, init?: RequestInit) => {
                if (init?.method === 'POST') {
                    return json({}, 422);
                }
                if (String(url).includes('/pulls')) {
                    return json([{ html_url: 'https://github.com/o/r/pull/9' }]);
                }
                return json({}, 500);
            }),
        );
        await expect(
            createPullRequest(TOKEN, REPO, { title: 't', head: 'feat', base: 'master', body: '' }),
        ).resolves.toEqual({ ok: true, prUrl: 'https://github.com/o/r/pull/9' });
    });

    it('createPullRequest 422 without existing url fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (_url: string, init?: RequestInit) => {
                if (init?.method === 'POST') {
                    return json({}, 422);
                }
                return json([]);
            }),
        );
        await expect(
            createPullRequest(TOKEN, REPO, { title: 't', head: 'feat', base: 'master', body: '' }),
        ).resolves.toEqual({ ok: false, error: 'PR 已存在但回查失败' });
    });

    it('createPullRequest maps other failures', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response('boom', {
                        status: 500,
                        headers: { 'content-type': 'text/plain' },
                    }),
            ),
        );
        const result = await createPullRequest(TOKEN, REPO, {
            title: 't',
            head: 'feat',
            base: 'master',
            body: '',
        });
        expect(result.ok).toBe(false);
        expect(result.error).toContain('创建 PR 失败');
        expect(result.error).toContain('500');
    });

    it('mergePullRequest succeeds on 200', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ merged: true, sha: 'deadbeef' })),
        );
        await expect(mergePullRequest(TOKEN, REPO, 7, { mergeMethod: 'squash' })).resolves.toEqual({
            ok: true,
            merged: true,
            sha: 'deadbeef',
        });
    });

    it('mergePullRequest treats already-merged 422 as success', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response('{"message":"Pull Request is not open"}', {
                        status: 422,
                        headers: { 'content-type': 'application/json' },
                    }),
            ),
        );
        await expect(mergePullRequest(TOKEN, REPO, 7)).resolves.toEqual({
            ok: true,
            merged: true,
        });
    });

    it('mergePullRequest marks conflict as non-retryable', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response('{"message":"Merge conflict"}', { status: 409 })),
        );
        const result = await mergePullRequest(TOKEN, REPO, 7);
        expect(result.ok).toBe(false);
        expect(result.retryable).toBe(false);
        expect(result.error).toContain('409');
    });

    it('mergePullRequest marks stacked 403 as stackedMergeForbidden', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            message:
                                'Merging stacked PRs via this endpoint is not supported. Use the asynchronous merge endpoint instead.',
                            status: '403',
                        }),
                        { status: 403, headers: { 'content-type': 'application/json' } },
                    ),
            ),
        );
        const result = await mergePullRequest(TOKEN, REPO, 7);
        expect(result.ok).toBe(false);
        expect(result.retryable).toBe(false);
        expect(result.stackedMergeForbidden).toBe(true);
        expect(isStackedMergeSyncForbidden(result.error)).toBe(true);
    });

    it('parsePullRequestStack reads stack or null', () => {
        expect(parsePullRequestStack(null)).toBeNull();
        expect(parsePullRequestStack({})).toBeNull();
        expect(
            parsePullRequestStack({
                stack: { id: 10, number: 2, size: 3, position: 2 },
            }),
        ).toEqual({ id: 10, number: 2, size: 3, position: 2 });
        expect(
            parsePullRequestStack({ stack: { id: 1, number: 1, size: 1, position: 0 } }),
        ).toBeNull();
    });

    it('mergePullRequestAsync returns pending uuid on 202', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json(
                    {
                        status: 'pending',
                        details: {
                            message: 'Merge request enqueued.',
                            uuid: 'req-uuid-1',
                            merge_method: 'squash',
                            merge_action: 'direct_merge',
                            expected_head_sha: 'abc',
                        },
                    },
                    202,
                ),
            ),
        );
        await expect(
            mergePullRequestAsync(TOKEN, REPO, 7, { sha: 'abc', mergeMethod: 'squash' }),
        ).resolves.toEqual({
            ok: true,
            status: 'pending',
            uuid: 'req-uuid-1',
        });
    });

    it('mergePullRequestAsync reuses uuid on 409', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json(
                    {
                        status: 'pending',
                        details: {
                            message: 'already enqueued',
                            uuid: 'existing-uuid',
                            merge_method: 'squash',
                            merge_action: 'direct_merge',
                            expected_head_sha: 'abc',
                        },
                    },
                    409,
                ),
            ),
        );
        await expect(mergePullRequestAsync(TOKEN, REPO, 7)).resolves.toEqual({
            ok: true,
            status: 'pending',
            uuid: 'existing-uuid',
        });
    });

    it('mergePullRequestAsync treats 200 merged as success', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json({
                    status: 'merged',
                    details: { message: 'Pull request was merged.', sha: 'deadbeef' },
                }),
            ),
        );
        await expect(mergePullRequestAsync(TOKEN, REPO, 7)).resolves.toEqual({
            ok: true,
            status: 'merged',
            merged: true,
            sha: 'deadbeef',
            uuid: undefined,
        });
    });

    it('getMergePullRequestAsync maps terminal statuses and 24h 404', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json({
                    status: 'merged',
                    details: { message: 'merged', sha: 'cafe' },
                }),
            ),
        );
        await expect(getMergePullRequestAsync(TOKEN, REPO, 7, 'u1')).resolves.toEqual({
            ok: true,
            status: 'merged',
            merged: true,
            sha: 'cafe',
            uuid: 'u1',
        });

        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json({
                    status: 'failed',
                    details: { message: 'rules blocked' },
                }),
            ),
        );
        await expect(getMergePullRequestAsync(TOKEN, REPO, 7, 'u2')).resolves.toEqual({
            ok: false,
            status: 'failed',
            uuid: 'u2',
            error: 'rules blocked',
            retryable: false,
        });

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ message: 'Not Found' }, 404)),
        );
        const expired = await getMergePullRequestAsync(TOKEN, REPO, 7, 'old');
        expect(expired.ok).toBe(false);
        expect(expired.expired).toBe(true);
        expect(expired.retryable).toBe(false);
    });

    it('searchIssues maps items and empty on error', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json({
                    items: [
                        {
                            number: 1,
                            title: 'a',
                            state: 'open',
                            repository_url: 'https://api.github.com/repos/org/app',
                        },
                        { number: 2, title: 'b', state: 'closed' },
                    ],
                }),
            ),
        );
        const found = await searchIssues(TOKEN, 'is:issue', 5);
        expect(found).toEqual([
            { repo: 'org/app', number: 1, title: 'a', state: 'open', htmlUrl: undefined },
            { repo: '', number: 2, title: 'b', state: 'closed', htmlUrl: undefined },
        ]);

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({}, 500)),
        );
        await expect(searchIssues(TOKEN, 'q')).resolves.toEqual([]);

        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({})),
        );
        await expect(searchIssues(TOKEN, 'q')).resolves.toEqual([]);
    });
});
