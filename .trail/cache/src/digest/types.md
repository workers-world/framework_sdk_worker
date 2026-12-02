# src/digest/types.ts

- DigestCadenceId · type · L6-L6 — type DigestCadenceId = 'daily' | 'weekly' | 'monthly';
- DigestCadence · interface · L8-L14 — interface DigestCadence
- periodKey · method · L11-L11 — periodKey(date?: Date): string
- periodLabel · method · L13-L13 — periodLabel(date?: Date): string
- DigestSectionResult · type · L16-L19 — type DigestSectionResult = | { status: 'skip'; reason?: string } | { status: 'ok'; lines: string[]; highlightCount?: number } | { status: 'error'; message: string };
- DigestSection · interface · L21-L26 — interface DigestSection<TEnv = unknown>
- collect · method · L25-L25 — collect(env: TEnv): Promise<DigestSectionResult>
- DigestDefinition · interface · L28-L35 — interface DigestDefinition<TEnv = unknown>
- DigestCapabilityDescriptor · interface · L37-L44 — interface DigestCapabilityDescriptor
- ComposedDigestMail · interface · L46-L59 — interface ComposedDigestMail
- CollectedDigestSection · interface · L61-L66 — interface CollectedDigestSection
- ScheduledDigestRunResult · interface · L68-L76 — interface ScheduledDigestRunResult
- DigestRunRequestBody · interface · L78-L86 — interface DigestRunRequestBody
- DigestDeliverMeta · interface · L89-L94 — interface DigestDeliverMeta
- DigestRunResponseBody · interface · L96-L104 — interface DigestRunResponseBody
