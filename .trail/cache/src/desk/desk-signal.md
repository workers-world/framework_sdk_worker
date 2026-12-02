# src/desk/desk-signal.ts

- DeskSignalInvestEvent · type · L5-L22 — type DeskSignalInvestEvent = { type: 'invest_event'; eventId: string; underlying: string; importance: number; title: string; link: string; feedName: string; category: string; tags: string[]; aiSummary: string | null; createdAt: number; marketRegion?: string | null; /** 旁路投递操作关联 ID，写入 signal_buffer.tech_trace_id */ traceId?: string; /** W3C traceparent（与 traceId 映射，Queue 传播 OTel） */ traceparent?: string; };
- DeskSignalAdviceLead · type · L24-L35 — type DeskSignalAdviceLead = { type: 'advice_lead'; adviceId: number; underlying: string; action: 'watch' | 'research' | 'risk_note'; rationale: string; confidence: number; sourceId: string; name?: string; traceId?: string; traceparent?: string; };
- DeskSignal · type · L37-L37 — type DeskSignal = DeskSignalInvestEvent | DeskSignalAdviceLead;
- buildDeskSignalId · function · L40-L45 — function buildDeskSignalId(signal: DeskSignal): string
- deskSignalImportance · function · L47-L52 — function deskSignalImportance(signal: DeskSignal): number
- isOptionalTraceId · function · L54-L56 — function isOptionalTraceId(value: unknown): boolean
- isOptionalTraceparent · function · L58-L60 — function isOptionalTraceparent(value: unknown): boolean
- isDeskSignal · function · L62-L96 — function isDeskSignal(value: unknown): value is DeskSignal
