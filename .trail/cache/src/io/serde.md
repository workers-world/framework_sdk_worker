# src/io/serde.ts

- WorkerIoDecodeError · class · L6-L11 — class WorkerIoDecodeError extends Error
- constructor · method · L7-L10 — constructor(message: string)
- encodeWorkerIoEnvelope · function · L14-L16 — function encodeWorkerIoEnvelope(e: WorkerIoEnvelope): string
- decodeWorkerIoEnvelope · function · L18-L26 — function decodeWorkerIoEnvelope(json: string): WorkerIoEnvelope
- assertWorkerIoEnvelope · function · L28-L35 — function assertWorkerIoEnvelope(raw: unknown): WorkerIoEnvelope
- tryDecodeWorkerIoEnvelope · function · L37-L43 — function tryDecodeWorkerIoEnvelope(json: string): WorkerIoEnvelope | null
