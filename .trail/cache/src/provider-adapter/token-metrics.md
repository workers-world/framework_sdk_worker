# src/provider-adapter/token-metrics.ts

- TokenMetrics · type · L3-L3 — type TokenMetrics = TokenBuckets & { cost_usd: number };
- emptyTokenMetrics · function · L5-L14 — function emptyTokenMetrics(): TokenMetrics
- asFinite · function · L16-L25 — function asFinite(value: unknown): number
- tokensFromRecord · function · L27-L41 — function tokensFromRecord(tokens: unknown): Omit<TokenMetrics, 'cost_usd'> | null
- SumTokenMetricsOptions · interface · L43-L48 — interface SumTokenMetricsOptions
- messageCreatedMs · function · L50-L64 — function messageCreatedMs(msg: Record<string, unknown>): number | null
- operationMessagePrefix · function · L66-L68 — function operationMessagePrefix(operationId: string): string
- messageIdMatchesOperationPrefix · function · L70-L72 — function messageIdMatchesOperationPrefix(id: string, prefix: string): boolean
- messagesForOperation · function · L78-L113 — function messagesForOperation( messages: readonly unknown[], operationId: string, ): unknown[] | null
- ScopedMessages · type · L115-L119 — type ScopedMessages = | { mode: 'all'; scope: readonly unknown[] } | { mode: 'operation_window'; scope: readonly unknown[] } | { mode: 'since_ms'; scope: readonly unknown[] } | { mode: 'empty'; scope: readonly unknown[] };
- resolveScopedMessages · function · L121-L142 — function resolveScopedMessages( messages: readonly unknown[], options: SumTokenMetricsOptions | undefined, ): ScopedMessages
- messageMatchesSinceMs · function · L144-L147 — function messageMatchesSinceMs(msg: Record<string, unknown>, sinceMs: number): boolean
- accumulateAssistantMetrics · function · L149-L172 — function accumulateAssistantMetrics(messages: readonly unknown[], out: TokenMetrics): number
- sumTokenMetricsFromMessages · function · L178-L227 — function sumTokenMetricsFromMessages( messages: readonly unknown[], options?: SumTokenMetricsOptions, ): TokenMetrics
- totalTokens · function · L229-L237 — function totalTokens(m: TokenBuckets): number
- usageSnapshotFromMetrics · function · L239-L252 — function usageSnapshotFromMetrics( metrics: TokenMetrics, correlationId: string, ): UsageSnapshot
- filterMessagesForRun · function · L255-L277 — function filterMessagesForRun( messages: readonly unknown[], options: SumTokenMetricsOptions, ): unknown[]
