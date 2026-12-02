# src/ops-error/report.ts

- OpsErrorPayload · interface · L10-L27 — interface OpsErrorPayload
- OpsErrorEnv · interface · L29-L35 — interface OpsErrorEnv extends IntakeEnv
- resolveAlertTo · function · L37-L39 — function resolveAlertTo(env: OpsErrorEnv, override?: string): string | undefined
- truncateLine · function · L47-L49 — function truncateLine(text: string, max: number): string
- formatContextLines · function · L51-L57 — function formatContextLines(context: LogFields): string[]
- buildOpsEmailBody · function · L59-L69 — function buildOpsEmailBody(payload: OpsErrorPayload, context: LogFields): string
- submitOpsErrorIntake · function · L75-L111 — function submitOpsErrorIntake( env: OpsErrorEnv, payload: OpsErrorPayload, ctx?: Pick<ExecutionContext, 'waitUntil'>, ): void
- reportOpsError · function · L114-L153 — async function reportOpsError( env: OpsErrorEnv, payload: OpsErrorPayload, ): Promise<NotifyResult>
- reportOpsErrorAsync · function · L156-L170 — function reportOpsErrorAsync( env: OpsErrorEnv, payload: OpsErrorPayload, ctx?: Pick<ExecutionContext, 'waitUntil'>, ): void
