# src/io/transports/sse.ts

- encodeWorkerIoSseFrame · function · L11-L15 — function encodeWorkerIoSseFrame(envelope: WorkerIoEnvelope): string
- decodeWorkerIoSseFrame · function · L17-L22 — function decodeWorkerIoSseFrame(frame: SseFrame): WorkerIoEnvelope | null
- readWorkerIoOverSse · function · L25-L34 — async function* readWorkerIoOverSse( body: ReadableStream<Uint8Array>, ): AsyncGenerator<WorkerIoEnvelope>
