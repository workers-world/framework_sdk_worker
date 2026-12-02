# src/observability/cf-agents.ts

- CfAgentsIdentity · type · L8-L13 — type CfAgentsIdentity = { agentName: string; agentId: string; conversationId?: string; lineageId?: string; };
- buildCfAgentsTelemetryMetadata · function · L16-L41 — function buildCfAgentsTelemetryMetadata(input: { /** draft 血缘；有则同时作为 conversationId（Dashboard / sch1 互链） */ lineageId?: string; /** 无 draft 时的故事键（Chat DO 名或 mint 的 32-hex） */ conversationId?: string; draftId?: number; source?: string; }): Record<string, string | number>
- buildCfAgentsLineagePointer · function · L43-L53 — function buildCfAgentsLineagePointer(lineageId: string): { agentName: string; agentId: string; conversationId: string; }
- buildCfAgentsDashboardUrl · function · L56-L73 — function buildCfAgentsDashboardUrl(input: { accountId?: string; agentId?: string; conversationId?: string; }): string
- buildWorkersTraceUrl · function · L75-L80 — function buildWorkersTraceUrl(input: { accountId?: string; requestId?: string }): string
