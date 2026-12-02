# src/intake/submit-artifact.ts

- QualityArtifactMode · type · L42-L42 — type QualityArtifactMode = 'lite' | 'dump';
- QualityArtifactEnv · interface · L44-L51 — interface QualityArtifactEnv extends IntakeEnv
- SubmitQualityArtifactInput · interface · L53-L88 — interface SubmitQualityArtifactInput
- SubmitQualityArtifactResult · interface · L90-L93 — interface SubmitQualityArtifactResult extends SubmitIntakeResult
- resolveR2Bucket · function · L95-L97 — function resolveR2Bucket(env: QualityArtifactEnv): R2Bucket | undefined
- truncateSnapshot · function · L99-L121 — function truncateSnapshot( snapshot: Record<string, unknown>, mode: QualityArtifactMode, ): { snapshot: Record<string, unknown>; truncated: boolean }
- putIntakeOverflowJson · function · L124-L144 — async function putIntakeOverflowJson( env: QualityArtifactEnv, input: { worker: string; artifactType: string; storyId: string; filename: string; body: string; contentType?: string; }, ): Promise<{ r2Key: string; sizeBytes: number } | null>
- buildWorkerIoStreamBlocks · function · L146-L227 — async function buildWorkerIoStreamBlocks( env: QualityArtifactEnv, input: { worker: string; artifactType: string; storyId: string; envelopes: WorkerIoEnvelope[]; title?: string; }, ): Promise<{ blocks: IntakeEvidenceBlock[]; truncated: boolean }>
- appendObsAndAgentBlocks · function · L229-L274 — function appendObsAndAgentBlocks( blocks: IntakeEvidenceBlock[], envelopes: WorkerIoEnvelope[], options?: { agentName?: string }, ): void
- appendAuditChainBlock · function · L276-L308 — async function appendAuditChainBlock( env: QualityArtifactEnv, storyId: string, blocks: IntakeEvidenceBlock[], ): Promise<boolean>
- dumpInspectionMarkdown · function · L310-L324 — function dumpInspectionMarkdown(input: { primaryRepo?: string; artifactType: string; storyId: string; }): string
- assembleQualityArtifact · function · L326-L466 — async function assembleQualityArtifact( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): Promise<{ event: IntakeEvent; truncated: boolean } | { error: string }>
- buildQualityArtifactEvent · function · L469-L474 — async function buildQualityArtifactEvent( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): Promise<{ event: IntakeEvent; truncated: boolean } | { error: string }>
- intakePublishArtifact · function · L481-L504 — async function intakePublishArtifact( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): Promise<SubmitQualityArtifactResult>
- submitQualityArtifact · function · L507-L512 — async function submitQualityArtifact( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): Promise<SubmitQualityArtifactResult>
- intakePublishArtifactAsync · function · L515-L531 — function intakePublishArtifactAsync( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): void
- submitQualityArtifactAsync · function · L534-L539 — function submitQualityArtifactAsync( env: QualityArtifactEnv, input: SubmitQualityArtifactInput, ): void
