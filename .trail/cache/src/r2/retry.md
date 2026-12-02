# src/r2/retry.ts

- isRetryableR2Error · function · L10-L21 — function isRetryableR2Error(error: unknown): boolean
- withR2Retry · function · L24-L42 — async function withR2Retry<T>( fn: () => Promise<T>, delaysMs: number[] = DEFAULT_R2_RETRY_DELAYS_MS, ): Promise<T>
