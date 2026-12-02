# src/idempotency/types.ts

- IdempotencyPhase · type · L6-L6 — type IdempotencyPhase = 'queued' | 'running' | 'completed' | 'failed';
- IdempotencyRecord · interface · L8-L13 — interface IdempotencyRecord
- IdempotencyStoreTryClaimInput · interface · L15-L20 — interface IdempotencyStoreTryClaimInput
- IdempotencyStoreTryClaimResult · type · L22-L24 — type IdempotencyStoreTryClaimResult = | { claimed: true } | { claimed: false; existing: IdempotencyRecord };
- IdempotencyStoreConfirmInput · interface · L26-L30 — interface IdempotencyStoreConfirmInput
- IdempotencyStore · interface · L36-L45 — interface IdempotencyStore
- tryClaim · method · L37-L40 — tryClaim( key: string, input: IdempotencyStoreTryClaimInput, ): Promise<IdempotencyStoreTryClaimResult>
- confirmSuccess · method · L41-L41 — confirmSuccess(key: string, input?: IdempotencyStoreConfirmInput): Promise<void>
- release · method · L43-L43 — release(key: string): Promise<void>
- get · method · L44-L44 — get(key: string): Promise<IdempotencyRecord | null>
- ReuseIfActiveTryClaimOptions · type · L47-L51 — type ReuseIfActiveTryClaimOptions = { force?: boolean; jobRef?: string; ttlSeconds?: number; };
- ReuseIfActiveTryClaimResult · type · L53-L56 — type ReuseIfActiveTryClaimResult = | { action: 'claim'; jobRef?: string } | { action: 'reuse'; record: IdempotencyRecord; jobRef?: string } | { action: 'skip'; reason: 'force' };
- BlockIfSucceededTryClaimOptions · type · L58-L62 — type BlockIfSucceededTryClaimOptions = { force?: boolean; jobRef?: string; ttlSeconds?: number; };
- BlockIfSucceededTryClaimResult · type · L64-L67 — type BlockIfSucceededTryClaimResult = | { action: 'claim'; jobRef?: string } | { action: 'blocked'; record: IdempotencyRecord } | { action: 'skip'; reason: 'force' };
