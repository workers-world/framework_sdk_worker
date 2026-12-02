# src/agent/registry.ts

- registerAgentProvider · function · L23-L25 — function registerAgentProvider(provider: AgentProvider): void
- getAgentProvider · function · L27-L29 — function getAgentProvider(id: AgentProviderId): AgentProvider | undefined
- listRegisteredProviders · function · L31-L33 — function listRegisteredProviders(): AgentProviderId[]
- ensureDefaultAgentProviders · function · L35-L43 — function ensureDefaultAgentProviders(): void
- requireProvider · function · L45-L52 — function requireProvider(id: AgentProviderId): AgentProvider
- listAgentModels · function · L54-L67 — async function listAgentModels( providerId: AgentProviderId, ctx: AgentProviderContext, ): Promise<AgentModelsListResult>
- createAgentRun · function · L69-L82 — async function createAgentRun( input: AgentCreateInput, ctx: AgentProviderContext, ): Promise<AgentCreateResult>
- fetchAgentRun · function · L84-L93 — async function fetchAgentRun( ref: AgentRunRef, ctx: AgentProviderContext, ): Promise<AgentRunResult>
- listAgentRunsByPrUrl · function · L95-L106 — async function listAgentRunsByPrUrl( providerId: AgentProviderId, prUrl: string, ctx: AgentProviderContext, opts?: { includeArchived?: boolean; limit?: number }, ): Promise<AgentListByPrResult>
- archiveAgent · function · L108-L121 — async function archiveAgent( ref: AgentRunRef, ctx: AgentProviderContext, ): Promise<AgentArchiveResult>
- streamAgentRun · function · L123-L137 — async function* streamAgentRun( ref: AgentRunRef, ctx: AgentProviderContext, opts?: AgentStreamOptions, ): AsyncGenerator<AgentStreamEvent>
