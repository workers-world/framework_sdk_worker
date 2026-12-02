# src/desk/traceparent.ts

- createTraceparent · function · L11-L13 — function createTraceparent(): string
- injectTraceparent · function · L15-L19 — function injectTraceparent(headers: HeadersInit | Headers, traceparent: string): Headers
- readTraceparent · function · L21-L24 — function readTraceparent(request: Request): string | undefined
- readCfRequestId · function · L26-L29 — function readCfRequestId(response: Response): string | undefined
- createDeskSignalTraceBundle · function · L32-L38 — function createDeskSignalTraceBundle(): { traceId: string; traceparent: string }
