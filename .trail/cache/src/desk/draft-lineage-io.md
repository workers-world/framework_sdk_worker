# src/desk/draft-lineage-io.ts

- DraftLineageAction · type · L22-L33 — type DraftLineageAction = | 'batch.started' | 'signal.buffered' | 'sector.expanded' | 'rule.evaluated' | 'fund.resolved' | 'llm.generated' | 'draft.inserted' | 'status.patched' | 'eval.outcome' | 'qa.answered' | 'intake.exported';
- DraftLineageCfAgents · type · L35-L39 — type DraftLineageCfAgents = { agentName: string; agentId: string; conversationId: string; };
- DraftLineageData · type · L41-L59 — type DraftLineageData = { lineageId: string; draftId?: number; underlying?: string; step?: string; worker?: string; service?: string; inputs?: Record<string, unknown>; outputs?: Record<string, unknown>; agent?: { caller?: string; model?: string; ok?: boolean; error?: string; }; cfAgents?: DraftLineageCfAgents; cfRequestId?: string; durationMs?: number; };
- CreateDraftLineageEnvelopeInput · type · L61-L70 — type CreateDraftLineageEnvelopeInput = { lineageId: string; eventId: string; source: string; action: DraftLineageAction; data: Omit<DraftLineageData, 'lineageId'>; wwsummary: string; terminal?: boolean; error?: WorkerIoError; };
- newLineageEventId · function · L73-L75 — function newLineageEventId(): string
- storyTraceparent · function · L77-L91 — function storyTraceparent( lineageId: string, eventId: string, ): { traceparent?: string; tracestate?: string; }
- createDraftLineageEnvelope · function · L93-L108 — function createDraftLineageEnvelope( input: CreateDraftLineageEnvelopeInput, ): WorkerIoEnvelope<DraftLineageData>
- AppendDraftLineageInput · type · L110-L118 — type AppendDraftLineageInput = Omit<CreateDraftLineageEnvelopeInput, 'eventId'> & { eventId?: string; /** audit-log actor；缺省 system */ actor?: string; /** audit-log target，缺省 draft:{draftId} 或 underlying:{symbol} */ target?: string; /** audit-log action，缺省 draft.lineage.{action} */ auditAction?: string; };
- AppendDraftLineageDeps · type · L120-L128 — type AppendDraftLineageDeps = { auditLog?: Fetcher; auditToken?: SecretLike; ctx?: Pick<ExecutionContext, 'waitUntil'>; worker: string; service: string; /** D1 等本地低延迟时间线；fail-open */ persistLocal?: (envelope: WorkerIoEnvelope<DraftLineageData>) => Promise<void>; };
- defaultTarget · function · L130-L138 — function defaultTarget(data: DraftLineageData): string
- appendDraftLineage · function · L141-L173 — async function appendDraftLineage( deps: AppendDraftLineageDeps, input: AppendDraftLineageInput, ): Promise<WorkerIoEnvelope<DraftLineageData>>
- resolvePrimaryLineageId · function · L176-L184 — function resolvePrimaryLineageId(traceIds: string[], fallback: string): string
