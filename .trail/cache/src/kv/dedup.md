# src/kv/dedup.ts

- ClaimSendSlotResult · type · L19-L19 — type ClaimSendSlotResult = 'claimed' | 'duplicate' | 'skipped';
- bytesToHex · function · L21-L23 — function bytesToHex(bytes: Uint8Array): string
- normalizeKvDedupKey · function · L25-L33 — async function normalizeKvDedupKey(rawKey: string): Promise<string>
- checkDuplicate · function · L35-L45 — async function checkDuplicate( kv: KVNamespace | undefined, dedupKey: string | undefined, ): Promise<boolean>
- markSent · function · L47-L57 — async function markSent( kv: KVNamespace | undefined, dedupKey: string | undefined, ttlSeconds: number, ): Promise<void>
- claimSendSlot · function · L60-L77 — async function claimSendSlot( kv: KVNamespace | undefined, dedupKey: string | undefined, pendingTtlSeconds: number = DEFAULT_PENDING_TTL_SECONDS, ): Promise<ClaimSendSlotResult>
- confirmSent · function · L80-L86 — async function confirmSent( kv: KVNamespace | undefined, dedupKey: string | undefined, sentTtlSeconds: number, ): Promise<void>
- sleepMs · function · L88-L90 — function sleepMs(ms: number): Promise<void>
- dedupKeyFingerprint · function · L93-L96 — async function dedupKeyFingerprint(safeKey: string): Promise<string>
- releaseClaim · function · L99-L124 — async function releaseClaim( kv: KVNamespace | undefined, dedupKey: string | undefined, ): Promise<void>
