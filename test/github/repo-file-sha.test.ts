import { afterEach, describe, expect, it, vi } from 'vitest';
import { probeRepoFileSha } from '../../src/github/repo-file-sha.js';

const TOKEN = 'tok';
const REPO = 'org/app';

function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });
}

describe('probeRepoFileSha', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('returns sha null when GraphQL object is missing', async () => {
        const spy = vi.fn(async (url: string, init?: RequestInit) => {
            expect(String(url)).toBe('https://api.github.com/graphql');
            const body = JSON.parse(String(init?.body)) as {
                variables?: { expression?: string };
            };
            expect(body.variables?.expression).toBe('feat:src/a.md');
            return json({ data: { repository: { object: null } } });
        });
        vi.stubGlobal('fetch', spy);
        await expect(probeRepoFileSha(TOKEN, REPO, '/src/a.md', 'feat')).resolves.toEqual({
            ok: true,
            sha: null,
        });
        expect(spy.mock.calls.some((c) => String(c[0]).includes('/contents/'))).toBe(false);
    });

    it('returns blob oid when the file exists', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                json({
                    data: { repository: { object: { __typename: 'Blob', oid: 'abc123' } } },
                }),
            ),
        );
        await expect(probeRepoFileSha(TOKEN, REPO, 'a.md', 'feat')).resolves.toEqual({
            ok: true,
            sha: 'abc123',
        });
    });

    it('fails when repository is null', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ data: { repository: null } })),
        );
        await expect(probeRepoFileSha(TOKEN, REPO, 'a.md', 'feat')).resolves.toEqual({ ok: false });
    });

    it('fails on HTTP error', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ message: 'forbidden' }, 403)),
        );
        await expect(probeRepoFileSha(TOKEN, REPO, 'a.md', 'feat')).resolves.toEqual({ ok: false });
    });

    it('fails when the path is a directory', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ data: { repository: { object: { __typename: 'Tree' } } } })),
        );
        await expect(probeRepoFileSha(TOKEN, REPO, 'src', 'feat')).resolves.toEqual({ ok: false });
    });

    it('fails on GraphQL errors', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => json({ errors: [{ message: 'rate limited' }] })),
        );
        await expect(probeRepoFileSha(TOKEN, REPO, 'a.md', 'feat')).resolves.toEqual({ ok: false });
    });

    it('fails on invalid repo or empty path', async () => {
        const spy = vi.fn(async () => json({}));
        vi.stubGlobal('fetch', spy);
        await expect(probeRepoFileSha(TOKEN, 'bad', 'a.md', 'feat')).resolves.toEqual({
            ok: false,
        });
        await expect(probeRepoFileSha(TOKEN, REPO, '  ', 'feat')).resolves.toEqual({ ok: false });
        expect(spy).not.toHaveBeenCalled();
    });
});
