# src/ops-error/logger.ts

- OpsLogLevel · type · L7-L7 — type OpsLogLevel = 'debug' | 'info' | 'warn' | 'error';
- OpsLoggerOptions · interface · L9-L14 — interface OpsLoggerOptions
- OpsLogger · interface · L16-L21 — interface OpsLogger
- writeLog · function · L23-L43 — function writeLog( workerName: string, level: OpsLogLevel, event: string, fields: LogFields = {}, ): void
- truncate · function · L48-L50 — function truncate(text: string, max: number): string
- extractErrorMessage · function · L52-L58 — function extractErrorMessage(fields: LogFields, event: string): string
- pickHopFromFields · function · L60-L77 — function pickHopFromFields(fields: LogFields): IntakeHopMeta | undefined
- createOpsLogger · function · L80-L122 — function createOpsLogger(workerName: string, options: OpsLoggerOptions = {}): OpsLogger
- log · function · L83-L114 — log = (level: OpsLogLevel, event: string, fields: LogFields = {})
