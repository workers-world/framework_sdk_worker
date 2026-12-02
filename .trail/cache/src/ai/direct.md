# src/ai/direct.ts

- AiDirectChatMessage · interface · L15-L18 — interface AiDirectChatMessage
- AiDirectChatParams · interface · L20-L25 — interface AiDirectChatParams
- AiDirectChatResult · interface · L27-L32 — interface AiDirectChatResult
- AiDirectOptions · interface · L34-L39 — interface AiDirectOptions
- clampTemperature · function · L41-L46 — function clampTemperature(value: number | undefined): number | undefined
- extractDirectChatContent · function · L49-L74 — function extractDirectChatContent(raw: unknown): string | undefined
- runChatDirect · function · L80-L115 — async function runChatDirect( ai: Ai | undefined, params: AiDirectChatParams, options?: AiDirectOptions, ): Promise<AiDirectChatResult>
