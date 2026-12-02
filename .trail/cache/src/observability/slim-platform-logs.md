# src/observability/slim-platform-logs.ts

- SlimPlatformLogLine · interface · L6-L11 — interface SlimPlatformLogLine
- eventMessage · function · L19-L26 — function eventMessage(event: WorkersPlatformLogEvent): string
- eventService · function · L28-L38 — function eventService(event: WorkersPlatformLogEvent): string | undefined
- isRelevantLine · function · L40-L45 — function isRelevantLine(message: string): boolean
- slimPlatformLogsForAnalysis · function · L48-L80 — function slimPlatformLogsForAnalysis( events: WorkersPlatformLogEvent[], options?: { maxEvents?: number; maxChars?: number }, ): SlimPlatformLogLine[]
