# src/io/envelope.ts

- WorkerIoCategory · type · L9-L17 — type WorkerIoCategory = | 'workflow' | 'step' | 'attempt' | 'sleep' | 'wait' | 'rollback' | 'lifecycle' | 'system';
- WorkerIoError · interface · L19-L23 — interface WorkerIoError
- WorkerIoEnvelope · interface · L29-L54 — interface WorkerIoEnvelope<TData = unknown>
- formatStoredTraceparent · function · L60-L63 — function formatStoredTraceparent(raw: string): string
- formatStoredTracestate · function · L65-L71 — function formatStoredTracestate(raw: string): string
- CreateWorkerIoInput · type · L73-L86 — type CreateWorkerIoInput<TData = unknown> = { id: string; source: string; type: string; time?: string; data?: TData; wwstream?: string; wwcategory?: WorkerIoCategory; wwsummary?: string; wwterminal?: true; wwerror?: WorkerIoError; traceparent?: string; tracestate?: string; };
- createWorkerIoEnvelope · function · L88-L124 — function createWorkerIoEnvelope<TData = unknown>( input: CreateWorkerIoInput<TData>, ): WorkerIoEnvelope<TData>
- isWorkerIoTerminal · function · L127-L140 — function isWorkerIoTerminal(e: WorkerIoEnvelope): boolean
- isWorkerIoEnvelope · function · L142-L154 — function isWorkerIoEnvelope(raw: unknown): raw is WorkerIoEnvelope
