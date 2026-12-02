# src/agent/provider.ts

- AgentProviderCapabilities · interface · L15-L24 — interface AgentProviderCapabilities
- AgentProviderContext · interface · L26-L29 — interface AgentProviderContext
- AgentProvider · interface · L31-L51 — interface AgentProvider
- listModels · method · L34-L34 — listModels(ctx: AgentProviderContext): Promise<AgentModelsListResult>
- createRun · method · L35-L35 — createRun(input: AgentCreateInput, ctx: AgentProviderContext): Promise<AgentCreateResult>
- streamRun · method · L36-L40 — streamRun?( ref: AgentRunRef, ctx: AgentProviderContext, opts?: AgentStreamOptions, ): AsyncIterable<AgentStreamEvent>
- fetchRun · method · L41-L41 — fetchRun?(ref: AgentRunRef, ctx: AgentProviderContext): Promise<AgentRunResult>
- listByPrUrl · method · L42-L46 — listByPrUrl?( prUrl: string, ctx: AgentProviderContext, opts?: { includeArchived?: boolean; limit?: number }, ): Promise<AgentListByPrResult>
- archive · method · L48-L48 — archive?(ref: AgentRunRef, ctx: AgentProviderContext): Promise<AgentArchiveResult>
- mapStreamEvent · method · L50-L50 — mapStreamEvent?(raw: unknown): AgentStreamEvent | null
