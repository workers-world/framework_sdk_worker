# src/intake/publish.ts

- IntakeProducerChannel · type · L17-L17 — type IntakeProducerChannel = 'ops' | 'artifact' | 'platform';
- IntakePublishContext · interface · L23-L30 — interface IntakePublishContext
- IntakePublishResult · type · L32-L32 — type IntakePublishResult = SubmitIntakeResult;
- intakePublishFinalize · function · L35-L56 — function intakePublishFinalize( event: IntakeEvent, context?: IntakePublishContext, ): IntakeEvent
- intakePublish · function · L62-L69 — async function intakePublish( env: IntakeEnv, event: IntakeEvent, context?: IntakePublishContext, ): Promise<IntakePublishResult>
- intakePublishAsync · function · L72-L79 — function intakePublishAsync( env: IntakeEnv, event: IntakeEvent, context?: IntakePublishContext, ): void
