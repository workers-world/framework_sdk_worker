# src/provider-adapter/ai-gateway-cost.ts

- ReviewGatewayMetadata · interface · L3-L8 — interface ReviewGatewayMetadata
- buildReviewGatewayMetadata · function · L11-L18 — function buildReviewGatewayMetadata(input: ReviewGatewayMetadata): Record<string, string>
- GatewayLogRow · interface · L20-L23 — interface GatewayLogRow
- asCost · function · L25-L34 — function asCost(value: unknown): number
- metadataRunId · function · L36-L43 — function metadataRunId(row: GatewayLogRow, expected: string): boolean
- FetchAiGatewayCostOnceResult · type · L45-L49 — type FetchAiGatewayCostOnceResult = | { status: 'no_credentials' } | { status: 'api_error'; httpStatus: number } | { status: 'invalid_response' } | { status: 'ok'; costUsd: number; matched: number };
- AwaitAiGatewayCostResult · type · L51-L54 — type AwaitAiGatewayCostResult = | { outcome: 'ok'; costUsd: number; matched: number; attempts: number } | { outcome: 'no_credentials' } | { outcome: 'api_failed'; attempts: number; lastHttpStatus?: number };
- AiGatewayCostLogFn · type · L56-L56 — type AiGatewayCostLogFn = (event: string, detail?: Record<string, unknown>) => void;
- backoffDelayMs · function · L65-L68 — function backoffDelayMs(initialDelayMs: number, attemptIndex: number): number
- fetchAiGatewayCostOnce · function · L73-L139 — async function fetchAiGatewayCostOnce(options: { accountId?: string; apiToken?: string; gatewayId: string; runId: string; startedAtMs: number; fetchImpl?: typeof fetch; }): Promise<FetchAiGatewayCostOnceResult>
- awaitAiGatewayCostUsd · function · L144-L220 — async function awaitAiGatewayCostUsd(options: { accountId?: string; apiToken?: string; gatewayId: string; runId: string; startedAtMs: number; fetchImpl?: typeof fetch; sleep?: (ms: number) => Promise<void>; log?: AiGatewayCostLogFn; maxAttempts?: number; initialDelayMs?: number; }): Promise<AwaitAiGatewayCostResult>
- resolveGatewayCostUsd · function · L227-L238 — function resolveGatewayCostUsd(options: { gateway: AwaitAiGatewayCostResult; messageCostUsd: number; }): { costUsd: number; source: CostSource }
