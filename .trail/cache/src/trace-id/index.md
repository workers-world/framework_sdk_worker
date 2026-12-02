# src/trace-id/index.ts

- TraceDomain · type · L21-L21 — type TraceDomain = (typeof TRACE_DOMAINS)[number];
- InvalidTraceIdError · class · L29-L34 — class InvalidTraceIdError extends Error
- constructor · method · L30-L33 — constructor(message: string)
- ParsedTraceparent · type · L36-L41 — type ParsedTraceparent = { version: string; traceId: string; spanId: string; flags: string; };
- randomHex · function · L43-L51 — function randomHex(byteLen: number): string
- mintNonZero · function · L53-L61 — function mintNonZero(byteLen: number): string
- isTraceDomain · function · L63-L65 — function isTraceDomain(value: string): value is TraceDomain
- assertTraceDomain · function · L67-L72 — function assertTraceDomain(domain: string): TraceDomain
- normalizeTraceId · function · L75-L82 — function normalizeTraceId(raw: string): string
- normalizeSpanId · function · L84-L90 — function normalizeSpanId(raw: string): string
- isTraceId · function · L92-L99 — function isTraceId(value: string): boolean
- isSpanId · function · L101-L108 — function isSpanId(value: string): boolean
- mintTraceId · function · L111-L113 — function mintTraceId(): string
- mintSpanId · function · L116-L118 — function mintSpanId(): string
- formatTraceparent · function · L120-L128 — function formatTraceparent(traceId: string, spanId: string, flags = '01'): string
- parseTraceparent · function · L130-L143 — function parseTraceparent(raw: string): ParsedTraceparent
- formatTraceRef · function · L146-L150 — function formatTraceRef(input: { domain: string; traceId: string }): string
- formatTracestate · function · L153-L155 — function formatTracestate(domain: string): string
