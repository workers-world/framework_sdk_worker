/**
 * 易变业务 vars 进 KV 的薄封装（WW-1461）。
 * 不迁 Cron / Secrets / prompt 文件；不做跨 Worker 共享 D1 参数表。
 */

export type KvConfigCodec<T> = {
    parse: (raw: string) => T;
    serialize: (value: T) => string;
};

export type DefineKvConfigOptions<T> = {
    kv: KVNamespace;
    key: string;
    defaultValue: T;
    codec?: KvConfigCodec<T>;
};

const jsonCodec: KvConfigCodec<unknown> = {
    parse: (raw) => JSON.parse(raw) as unknown,
    serialize: (value) => JSON.stringify(value),
};

export type KvConfigHandle<T> = {
    key: string;
    get: () => Promise<T>;
    put: (value: T) => Promise<void>;
    /** 读失败或不存在时返回 default，不抛 */
    getOrDefault: () => Promise<T>;
};

export function defineKvConfig<T>(opts: DefineKvConfigOptions<T>): KvConfigHandle<T> {
    const codec = (opts.codec ?? jsonCodec) as KvConfigCodec<T>;
    const key = opts.key.trim();
    if (!key) {
        throw new Error('defineKvConfig: key required');
    }

    async function get(): Promise<T> {
        const raw = await opts.kv.get(key);
        if (raw == null || raw === '') {
            return opts.defaultValue;
        }
        return codec.parse(raw);
    }

    async function getOrDefault(): Promise<T> {
        try {
            return await get();
        } catch {
            return opts.defaultValue;
        }
    }

    async function put(value: T): Promise<void> {
        await opts.kv.put(key, codec.serialize(value));
    }

    return { key, get, put, getOrDefault };
}
