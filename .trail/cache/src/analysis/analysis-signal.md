# src/analysis/analysis-signal.ts

- AnalysisSignalInvestEvent · type · L6-L18 — type AnalysisSignalInvestEvent = { type: 'invest_event'; eventId: string; underlying?: string; importance: number; title: string; tags: string[]; aiSummary: string | null; category?: string; createdAt: number; /** 旁路投递操作关联 ID */ traceId?: string; };
- AnalysisSignalAdviceLead · type · L20-L30 — type AnalysisSignalAdviceLead = { type: 'advice_lead'; adviceId: number; underlying: string; action: 'watch' | 'research' | 'risk_note'; rationale: string; confidence: number; sourceId: string; name?: string; traceId?: string; };
- AnalysisSignal · type · L32-L32 — type AnalysisSignal = AnalysisSignalInvestEvent | AnalysisSignalAdviceLead;
- buildAnalysisSignalId · function · L35-L40 — function buildAnalysisSignalId(signal: AnalysisSignal): string
- analysisSignalImportance · function · L42-L47 — function analysisSignalImportance(signal: AnalysisSignal): number
- isOptionalTraceId · function · L49-L51 — function isOptionalTraceId(value: unknown): boolean
- isOptionalString · function · L53-L55 — function isOptionalString(value: unknown): boolean
- isAnalysisSignal · function · L57-L90 — function isAnalysisSignal(value: unknown): value is AnalysisSignal
