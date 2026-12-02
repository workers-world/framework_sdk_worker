# src/cursor/sse-parser.ts

- SseFrame · interface · L2-L6 — interface SseFrame
- parseSseBuffer · function · L12-L60 — function parseSseBuffer(buffer: string): { frames: SseFrame[]; remainder: string }
- flush · function · L24-L36 — flush = ()
- readSseStream · function · L63-L92 — async function* readSseStream(body: ReadableStream<Uint8Array>): AsyncGenerator<SseFrame>
