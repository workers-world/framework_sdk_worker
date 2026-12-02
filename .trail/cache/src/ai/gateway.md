# src/ai/gateway.ts

- AiGatewayConfig · interface · L1-L5 — interface AiGatewayConfig
- AiRunOptions · interface · L8-L14 — interface AiRunOptions
- resolveGatewayId · function · L16-L19 — function resolveGatewayId(gatewayId?: string): string
- buildAiGatewayConfig · function · L21-L31 — function buildAiGatewayConfig(env: { AI_GATEWAY_ID?: string; AIG_AUTH_TOKEN?: string; AIG_BYOK_ALIAS?: string; }): AiGatewayConfig
- isPrunaModel · function · L33-L35 — function isPrunaModel(model: string): boolean
- isReadableStream · function · L37-L39 — function isReadableStream(value: unknown): value is ReadableStream
- isFormData · function · L41-L43 — function isFormData(value: unknown): value is FormData
- valueUsesReadableStream · function · L45-L54 — function valueUsesReadableStream(value: unknown): boolean
- inputsUseReadableStream · function · L56-L58 — function inputsUseReadableStream(inputs: Record<string, unknown>): boolean
- inputsUseChatMessages · function · L60-L63 — function inputsUseChatMessages(inputs: Record<string, unknown>): boolean
- shouldUseAiGateway · function · L65-L76 — function shouldUseAiGateway(model: string, inputs: Record<string, unknown>): boolean
- buildGatewayExtraHeaders · function · L78-L89 — function buildGatewayExtraHeaders(config?: AiGatewayConfig): Record<string, string>
- applyRunExtras · function · L91-L118 — function applyRunExtras( options: Record<string, unknown>, extras?: AiRunOptions, ): Record<string, unknown>
- buildExtraHeadersOnly · function · L120-L127 — function buildExtraHeadersOnly(config?: AiGatewayConfig, extras?: AiRunOptions)
- aiGatewayRunOptions · function · L129-L138 — function aiGatewayRunOptions(config?: AiGatewayConfig, extras?: AiRunOptions)
- callAiModel · function · L140-L160 — async function callAiModel( ai: Ai, model: string, inputs: Record<string, unknown>, config?: AiGatewayConfig, extras?: AiRunOptions, ): Promise<unknown>
