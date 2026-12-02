# src/intake/hop-meta.ts

- IntakeHopMeta · interface · L17-L26 — interface IntakeHopMeta
- normalizeHopRequestId · function · L31-L34 — function normalizeHopRequestId(meta: IntakeHopMeta): string | undefined
- hasIntakeHopMeta · function · L36-L47 — function hasIntakeHopMeta(meta: IntakeHopMeta | undefined | null): boolean
- payloadHasHopPointer · function · L50-L66 — function payloadHasHopPointer(payload: Record<string, unknown>): boolean
- buildObservabilityRefBlock · function · L68-L87 — function buildObservabilityRefBlock( id: string, meta: IntakeHopMeta, options?: { title?: string }, ): IntakeEvidenceBlock | null
- mergeIndex · function · L89-L108 — function mergeIndex( index: Record<string, IntakePayloadIndexValue>, meta: IntakeHopMeta, ): Record<string, IntakePayloadIndexValue>
- upgradeFlatToV2 · function · L110-L140 — function upgradeFlatToV2( payload: Record<string, unknown>, meta: IntakeHopMeta, ): IntakePayloadEnvelope
- appendObsIfMissing · function · L142-L162 — function appendObsIfMissing( blocks: IntakeEvidenceBlock[], meta: IntakeHopMeta, ): IntakeEvidenceBlock[]
- intakeMergeHopMeta · function · L165-L180 — function intakeMergeHopMeta( payload: Record<string, unknown>, meta: IntakeHopMeta, ): Record<string, unknown>
- intakeMergeHopMetaIntoEvent · function · L182-L190 — function intakeMergeHopMetaIntoEvent(event: IntakeEvent, meta: IntakeHopMeta): IntakeEvent
- mergeIntakeHopMeta · function · L193-L219 — function mergeIntakeHopMeta(...parts: Array<IntakeHopMeta | undefined>): IntakeHopMeta
