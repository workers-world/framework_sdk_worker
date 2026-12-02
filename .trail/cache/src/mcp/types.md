# src/mcp/types.ts

- OpenApiDoc · type · L2-L10 — type OpenApiDoc = { openapi?: string; info?: { title?: string; version?: string; description?: string }; paths?: Record<string, unknown>; components?: Record<string, unknown>; servers?: Array<{ url: string; description?: string }>; tags?: Array<{ name: string; description?: string }>; [key: string]: unknown; };
- ApiRequestOptions · type · L13-L20 — type ApiRequestOptions = { method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD'; path: string; query?: Record<string, string | number | boolean | undefined>; body?: unknown; contentType?: string; rawBody?: boolean; };
- McpServiceEntry · interface · L26-L45 — interface McpServiceEntry
- McpHost · type · L48-L57 — type McpHost = { addMcpServer: ( name: string, binding: DurableObjectNamespace, ) => Promise<{ id: string; state: string }>; mcp: { getAITools: () => Record<string, unknown>; listServers?: () => Array<{ name?: string; serverName?: string; state?: string }>; }; };
