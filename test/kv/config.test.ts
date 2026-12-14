import { describe, expect, it, vi } from 'vitest';
import { defineKvConfig } from '../../src/kv/config.js';

function mockKv(store: Map<string, string>): KVNamespace {
    return {
        get: vi.fn(async (key: string) => store.get(key) ?? null),
        put: vi.fn(async (key: string, value: string) => {
            store.set(key, value);
        }),
    } as unknown as KVNamespace;
}

describe('defineKvConfig', () => {
    it('returns default when missing', async () => {
        const store = new Map<string, string>();
        const cfg = defineKvConfig({
            kv: mockKv(store),
            key: 'cfg:demo',
            defaultValue: { a: 1 },
        });
        expect(await cfg.get()).toEqual({ a: 1 });
    });

    it('round-trips JSON', async () => {
        const store = new Map<string, string>();
        const cfg = defineKvConfig({
            kv: mockKv(store),
            key: 'cfg:demo',
            defaultValue: { a: 0 },
        });
        await cfg.put({ a: 9 });
        expect(await cfg.get()).toEqual({ a: 9 });
    });
});
