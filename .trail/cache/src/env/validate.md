# src/env/validate.ts

- EnvMode · type · L3-L3 — type EnvMode = 'dev' | 'prod';
- EnvRule · type · L5-L12 — type EnvRule = { /** env 字段名 */ key: string; /** true=始终必填；prod=仅生产必填 */ required?: boolean | 'prod'; /** SecretLike 字段，用 resolveSecret 校验 */ secret?: boolean; };
- EnvValidationError · class · L14-L23 — class EnvValidationError extends Error
- constructor · method · L15-L22 — constructor( message: string, readonly mode: EnvMode, readonly missing: string[], )
- EnvLike · type · L25-L25 — type EnvLike = Record<string, unknown>;
- asEnvRecord · function · L27-L29 — function asEnvRecord(env: object): EnvLike
- getEnvMode · function · L32-L42 — function getEnvMode(env: EnvLike): EnvMode
- isEmptyValue · function · L44-L52 — function isEmptyValue(value: unknown): boolean
- isRuleMissing · function · L54-L61 — async function isRuleMissing(env: EnvLike, rule: EnvRule): Promise<boolean>
- isRuleRequired · function · L63-L71 — function isRuleRequired(rule: EnvRule, mode: EnvMode): boolean
- assertEnvAsync · function · L74-L99 — async function assertEnvAsync( env: object, rules: EnvRule[], options?: { mode?: EnvMode }, ): Promise<void>
- assertEnvOnce · function · L108-L122 — async function assertEnvOnce( env: object, rules: EnvRule[], options?: { mode?: EnvMode }, ): Promise<void>
- shouldResendDryRun · function · L125-L130 — function shouldResendDryRun(env: object, apiKey?: string): boolean
- logResendDryRun · function · L132-L134 — function logResendDryRun(payload: Record<string, unknown>): void
