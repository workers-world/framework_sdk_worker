# src/intake/submit.ts

- IntakeEnv · interface · L10-L16 — interface IntakeEnv
- SubmitIntakeOptions · interface · L18-L22 — interface SubmitIntakeOptions
- stripTrailingSlashes · function · L24-L30 — function stripTrailingSlashes(value: string): string
- normalizeIntakeUrl · function · L32-L41 — function normalizeIntakeUrl(base: string): string
- validateIntakeEvent · function · L44-L70 — function validateIntakeEvent(event: IntakeEvent): string | null
- intakePublishPost · function · L76-L147 — async function intakePublishPost( env: IntakeEnv, event: IntakeEvent, ): Promise<SubmitIntakeResult>
- intakePublishPostAsync · function · L150-L172 — function intakePublishPostAsync( env: IntakeEnv, event: IntakeEvent, ctx?: Pick<ExecutionContext, 'waitUntil'>, ): void
- submitIntakeEvent · function · L178-L189 — async function submitIntakeEvent( env: IntakeEnv, event: IntakeEvent, options?: SubmitIntakeOptions, ): Promise<SubmitIntakeResult>
- submitIntakeEventAsync · function · L195-L218 — function submitIntakeEventAsync( env: IntakeEnv, event: IntakeEvent, ctx?: Pick<ExecutionContext, 'waitUntil'>, ): void
