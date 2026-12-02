# src/idempotency/block-if-succeeded.ts

- isInFlight · function · L11-L13 — function isInFlight(phase: IdempotencyPhase): boolean
- tryClaimBlockIfSucceeded · function · L18-L60 — async function tryClaimBlockIfSucceeded( store: IdempotencyStore, key: string, options?: BlockIfSucceededTryClaimOptions, ): Promise<BlockIfSucceededTryClaimResult>
