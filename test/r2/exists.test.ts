import { describe, expect, it, vi } from 'vitest';
import { r2ObjectExists } from '../../src/r2/exists.js';

function listBucket(objects: Array<{ key: string }>) {
    const list = vi.fn(async () => ({ objects, truncated: false }));
    return { bucket: { list } as unknown as R2Bucket, list };
}

describe('r2ObjectExists', () => {
    it('is true only when list returns the exact key', async () => {
        const { bucket, list } = listBucket([{ key: 'a.md' }]);
        expect(await r2ObjectExists(bucket, 'a.md')).toBe(true);
        expect(list).toHaveBeenCalledWith({ prefix: 'a.md', limit: 1 });
    });

    it('is false when prefix matches a longer key', async () => {
        const { bucket } = listBucket([{ key: 'a.md.bak' }]);
        expect(await r2ObjectExists(bucket, 'a.md')).toBe(false);
    });

    it('is false when list is empty', async () => {
        const { bucket } = listBucket([]);
        expect(await r2ObjectExists(bucket, 'missing.md')).toBe(false);
    });
});
