# src/agent/providers/cursor.ts

- requireCursorApiKey · function · L27-L29 — function requireCursorApiKey(ctx: AgentProviderContext): SecretLike | null
- toCursorRef · function · L31-L36 — function toCursorRef(ref: AgentRunRef): CursorAgentRunRef
- listModels · method · L49-L55 — async listModels(ctx: AgentProviderContext): Promise<AgentModelsListResult>
- createRun · method · L57-L87 — async createRun( input: AgentCreateInput, ctx: AgentProviderContext, ): Promise<AgentCreateResult>
- streamRun · method · L89-L108 — async *streamRun( ref: AgentRunRef, ctx: AgentProviderContext, opts?: AgentStreamOptions, ): AsyncIterable<AgentStreamEvent>
- fetchRun · method · L110-L124 — async fetchRun(ref: AgentRunRef, ctx: AgentProviderContext): Promise<AgentRunResult>
- listByPrUrl · method · L126-L158 — async listByPrUrl( prUrl: string, ctx: AgentProviderContext, opts?: { includeArchived?: boolean; limit?: number }, ): Promise<AgentListByPrResult>
- archive · method · L160-L173 — async archive(ref: AgentRunRef, ctx: AgentProviderContext): Promise<AgentArchiveResult>
- mapStreamEvent · method · L175-L184 — mapStreamEvent(raw: unknown): AgentStreamEvent | null
