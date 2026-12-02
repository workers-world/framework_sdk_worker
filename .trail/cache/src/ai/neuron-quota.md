# src/ai/neuron-quota.ts

- BillableUsageRecord · interface · L3-L7 — interface BillableUsageRecord
- FetchNeuronsResult · interface · L9-L13 — interface FetchNeuronsResult
- isWorkersAiMetric · function · L22-L31 — function isWorkersAiMetric(record: BillableUsageRecord): boolean
- fetchTodayNeuronsUsed · function · L34-L120 — async function fetchTodayNeuronsUsed( accountId: string, apiToken: string, date: Date = new Date(), ): Promise<FetchNeuronsResult>
- extractAiErrorMessage · function · L123-L151 — function extractAiErrorMessage(value: unknown): string
- isNeuronQuotaMessage · function · L160-L169 — function isNeuronQuotaMessage(message: string): boolean
- isNeuronQuotaError · function · L172-L180 — function isNeuronQuotaError(value: unknown): boolean
- hasNeuronQuotaRemaining · function · L182-L184 — function hasNeuronQuotaRemaining(used: number, limit = 10_000, reserve = 500): boolean
- neuronQuotaStatus · function · L186-L196 — function neuronQuotaStatus( used: number, limit = 10_000, reserve = 500, ): { remaining: number; exceeded: boolean }
