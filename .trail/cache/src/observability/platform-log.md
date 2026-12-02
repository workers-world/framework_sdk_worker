# src/observability/platform-log.ts

- WorkersPlatformLogMetadata · interface · L7-L22 — interface WorkersPlatformLogMetadata
- WorkersPlatformLogWorkers · interface · L25-L37 — interface WorkersPlatformLogWorkers
- WorkersPlatformLogEvent · interface · L40-L49 — interface WorkersPlatformLogEvent
- WorkersObservabilityCaptureRole · type · L51-L51 — type WorkersObservabilityCaptureRole = 'email' | 'consumer' | 'unknown';
- WorkersObservabilityCaptureBundle · interface · L54-L62 — interface WorkersObservabilityCaptureBundle
- isRecord · function · L64-L66 — function isRecord(value: unknown): value is Record<string, unknown>
- parsePlatformLogEvent · function · L69-L74 — function parsePlatformLogEvent(raw: unknown): WorkersPlatformLogEvent | null
- extractPlatformLogEventArray · function · L77-L100 — function extractPlatformLogEventArray(raw: unknown): unknown[]
- parsePlatformLogEvents · function · L103-L107 — function parsePlatformLogEvents(raw: unknown): WorkersPlatformLogEvent[]
- resolveInvocationIdFromLogEvent · function · L110-L128 — function resolveInvocationIdFromLogEvent( event: WorkersPlatformLogEvent, ): string | undefined
- buildObservabilityCaptureBundle · function · L131-L147 — function buildObservabilityCaptureBundle(input: { invocationId: string; events: WorkersPlatformLogEvent[]; fetchedAt?: string; role?: WorkersObservabilityCaptureRole; dedupKey?: string; }): WorkersObservabilityCaptureBundle
- observabilityCaptureR2Key · function · L150-L152 — function observabilityCaptureR2Key(invocationId: string): string
