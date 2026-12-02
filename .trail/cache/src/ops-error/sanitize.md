# src/ops-error/sanitize.ts

- LogFields · type · L1-L1 — type LogFields = Record<string, unknown>;
- segmentKey · function · L63-L69 — function segmentKey(key: string): string[]
- isSensitiveKey · function · L71-L82 — function isSensitiveKey(key: string): boolean
- isPlainObject · function · L84-L87 — function isPlainObject(value: object): boolean
- sanitizeValue · function · L89-L101 — function sanitizeValue(value: unknown): unknown
- sanitizeForLog · function · L104-L114 — function sanitizeForLog(fields: LogFields = {}): LogFields
