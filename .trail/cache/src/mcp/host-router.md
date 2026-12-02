# src/mcp/host-router.ts

- normalizePath · function · L8-L23 — function normalizePath(p: string): string
- matchEntry · function · L26-L34 — function matchEntry(entries: McpServiceEntry[], path: string): McpServiceEntry | null
- buildUrl · function · L36-L49 — function buildUrl(base: string, path: string, query?: ApiRequestOptions['query']): string
- HostRouterOptions · interface · L51-L62 — interface HostRouterOptions
- createHostRouter · function · L69-L156 — function createHostRouter( entries: McpServiceEntry[], opts: HostRouterOptions = {}, ): (env: unknown, options: ApiRequestOptions) => Promise<unknown>
