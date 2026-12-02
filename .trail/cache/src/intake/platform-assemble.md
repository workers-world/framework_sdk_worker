# src/intake/platform-assemble.ts

- intakePlatformAssembleErrorBurst · function · L20-L51 — function intakePlatformAssembleErrorBurst(input: { producer?: string; worker: string; reason?: string; error: string; dedupKey: string; requestId?: string; hop?: IntakeHopMeta; context?: Record<string, string | number | boolean>; payloadEnvelope: IntakePayloadEnvelope; summary?: string; severity?: IntakeSeverity; links?: IntakeLink[]; }): IntakeEvent
- intakePlatformAssembleQualityCluster · function · L54-L58 — function intakePlatformAssembleQualityCluster( input: Parameters<typeof buildQualityClusterIntake>[0], ): IntakeEvent
- intakePlatformAssembleQualityLogDigest · function · L61-L65 — function intakePlatformAssembleQualityLogDigest( input: Parameters<typeof buildQualityLogDigestIntake>[0], ): IntakeEvent
- intakePlatformAssembleOptLatencyDigest · function · L68-L72 — function intakePlatformAssembleOptLatencyDigest( input: Parameters<typeof buildOptLatencyDigestIntake>[0], ): IntakeEvent
- intakePlatformAssembleOptSlowTrace · function · L75-L79 — function intakePlatformAssembleOptSlowTrace( input: Parameters<typeof buildOptSlowTraceIntake>[0], ): IntakeEvent
- intakePlatformAssembleUncaughtException · function · L82-L103 — function intakePlatformAssembleUncaughtException(input: { producer?: string; worker: string; error: string; context?: Record<string, string | number | boolean>; hop?: IntakeHopMeta; requestId?: string; dedupKey?: string; links?: IntakeLink[]; }): IntakeEvent
