# src/resilience/provider-error/types.ts

- RetryKind · type · L7-L7 — type RetryKind = 'quota' | 'rate_limit' | 'transient' | 'permanent';
- RetryAction · type · L9-L9 — type RetryAction = 'retry' | 'defer_until' | 'reconnect' | 'give_up';
- RetryDecision · interface · L11-L18 — interface RetryDecision
- ClassifiableError · interface · L20-L30 — interface ClassifiableError
- ProviderErrorClassifier · interface · L32-L36 — interface ProviderErrorClassifier
- classify · method · L35-L35 — classify(input: ClassifiableError): RetryDecision | null
