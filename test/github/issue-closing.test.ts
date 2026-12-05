import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    addCloseIssueReferences,
    fetchIssueCloseCloser,
    formatPrematureDevTrackReopenComment,
    type IssueCloseCloser,
    isPrematureDevTrackAutoClose,
} from '../../src/github/issue-closing.js';

const TOKEN = 'tok';

describe('isPrematureDevTrackAutoClose', () => {
    const devPr: IssueCloseCloser = {
        kind: 'pull_request',
        number: 12,
        baseRefName: 'dev_00_20_00',
        merged: true,
        url: 'https://example/pr/12',
    };

    it('true when merged PR base equals default and default is dev track', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: devPr,
                defaultBranch: 'dev_00_20_00',
            }),
        ).toBe(true);
    });

    it('false when PR targets master', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: {
                    kind: 'pull_request',
                    number: 1,
                    baseRefName: 'master',
                    merged: true,
                    url: null,
                },
                defaultBranch: 'master',
            }),
        ).toBe(false);
    });

    it('false when human close (closer none)', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: { kind: 'none' },
                defaultBranch: 'dev_00_20_00',
            }),
        ).toBe(false);
    });

    it('false when state_reason is not_planned', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: devPr,
                defaultBranch: 'dev_00_20_00',
                stateReason: 'not_planned',
            }),
        ).toBe(false);
    });

    it('true for commit closer when default is dev track', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: {
                    kind: 'commit',
                    oid: 'abc123def456',
                    message: 'fix: x\n\nCloses #9',
                    url: null,
                },
                defaultBranch: 'dev_00_20_00',
            }),
        ).toBe(true);
    });

    it('false when PR base differs from default', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: {
                    kind: 'pull_request',
                    number: 3,
                    baseRefName: 'dev_00_19_00',
                    merged: true,
                    url: null,
                },
                defaultBranch: 'dev_00_20_00',
            }),
        ).toBe(false);
    });

    it('false when PR not merged', () => {
        expect(
            isPrematureDevTrackAutoClose({
                closer: { ...devPr, merged: false },
                defaultBranch: 'dev_00_20_00',
            }),
        ).toBe(false);
    });
});

describe('formatPrematureDevTrackReopenComment', () => {
    it('includes marker and GFM heading', () => {
        const body = formatPrematureDevTrackReopenComment({
            defaultBranch: 'dev_00_20_00',
            closer: {
                kind: 'pull_request',
                number: 42,
                baseRefName: 'dev_00_20_00',
                merged: true,
                url: null,
            },
        });
        expect(body).toContain('<!-- planning-premature-close-reopen -->');
        expect(body).toContain('### Agent 补充');
        expect(body).toContain('PR #42');
    });
});

describe('fetchIssueCloseCloser', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('parses PullRequest closer from CLOSED_EVENT', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                Response.json({
                    data: {
                        repository: {
                            issue: {
                                timelineItems: {
                                    nodes: [
                                        {
                                            closer: {
                                                __typename: 'PullRequest',
                                                number: 7,
                                                baseRefName: 'dev_00_21_00',
                                                merged: true,
                                                url: 'https://example/7',
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                }),
            ),
        );
        const result = await fetchIssueCloseCloser(TOKEN, 'workers-world/sch1', 9);
        expect(result).toEqual({
            ok: true,
            closer: {
                kind: 'pull_request',
                number: 7,
                baseRefName: 'dev_00_21_00',
                merged: true,
                url: 'https://example/7',
            },
        });
    });

    it('returns closer none when no closer on event', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                Response.json({
                    data: {
                        repository: {
                            issue: {
                                timelineItems: { nodes: [{ closer: null }] },
                            },
                        },
                    },
                }),
            ),
        );
        const result = await fetchIssueCloseCloser(TOKEN, 'o/r', 1);
        expect(result).toEqual({ ok: true, closer: { kind: 'none' } });
    });

    it('returns ok:false on graphql errors', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                Response.json({
                    errors: [{ message: 'rate limited' }],
                }),
            ),
        );
        const result = await fetchIssueCloseCloser(TOKEN, 'o/r', 1);
        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.reason).toContain('graphql');
        }
    });
});

describe('addCloseIssueReferences', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('resolves node ids then mutates', async () => {
        const spy = vi.fn(async (_url: string, init?: RequestInit) => {
            const body = JSON.parse(String(init?.body ?? '{}')) as { query?: string };
            if (body.query?.includes('pullRequest(number')) {
                return Response.json({
                    data: {
                        repository: {
                            issue: { id: 'ISSUE_ID' },
                            pullRequest: { id: 'PR_ID' },
                        },
                    },
                });
            }
            return Response.json({
                data: { addCloseIssueReferences: { issue: { id: 'ISSUE_ID' } } },
            });
        });
        vi.stubGlobal('fetch', spy);

        const result = await addCloseIssueReferences(TOKEN, 'o/r', {
            issueNumber: 10,
            pullNumber: 20,
        });
        expect(result).toEqual({ ok: true });
        expect(spy).toHaveBeenCalledTimes(2);
    });
});
