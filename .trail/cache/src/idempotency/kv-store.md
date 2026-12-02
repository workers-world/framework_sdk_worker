# src/idempotency/kv-store.ts

- StoredPayload · type · L19-L24 — type StoredPayload = { v: number; phase: IdempotencyPhase; jobRef?: string; updatedAt: string; };
- nowIso · function · L26-L28 — function nowIso(): string
- encodeRecord · function · L30-L38 — function encodeRecord(record: IdempotencyRecord): string
- decodeIdempotencyRecord · function · L40-L63 — function decodeIdempotencyRecord(raw: string): IdempotencyRecord | null
- KvIdempotencyStoreOptions · type · L65-L69 — type KvIdempotencyStoreOptions = { /** 写入 KV 前拼接在业务 key 前，便于与其它 dedup 键隔离 */ keyPrefix?: string; defaultSuccessTtlSeconds?: number; };
- KvIdempotencyStore · type · L71-L74 — type KvIdempotencyStore = IdempotencyStore & { /** 覆盖写入（推进 running 等）；仍走 KV best-effort 语义 */ persist(key: string, record: IdempotencyRecord, ttlSeconds: number): Promise<void>; };
- createKvIdempotencyStore · function · L79-L151 — function createKvIdempotencyStore( kv: KVNamespace, options?: KvIdempotencyStoreOptions, ): KvIdempotencyStore
- storageKey · function · L87-L89 — async function storageKey(key: string): Promise<string>
- read · function · L91-L98 — async function read(key: string): Promise<IdempotencyRecord | null>
- write · function · L100-L107 — async function write( key: string, record: IdempotencyRecord, ttlSeconds: number, ): Promise<void>
- get · method · L110-L112 — async get(key)
- tryClaim · method · L114-L129 — async tryClaim( key, input: IdempotencyStoreTryClaimInput, ): Promise<IdempotencyStoreTryClaimResult>
- confirmSuccess · method · L131-L140 — async confirmSuccess(key, input?: IdempotencyStoreConfirmInput): Promise<void>
- release · method · L142-L145 — async release(key): Promise<void>
- persist · method · L147-L149 — async persist(key, record, ttlSeconds)
