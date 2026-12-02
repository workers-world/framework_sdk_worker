# src/io/receipt.ts

- OfficialReceiptKind · type · L12-L12 — type OfficialReceiptKind = 'release' | 'box_test' | 'routine' | 'live_check';
- OfficialReceiptStatus · type · L14-L14 — type OfficialReceiptStatus = 'succeeded' | 'failed' | 'cancelled' | 'timeout' | 'waiting';
- OfficialReceiptFailureClass · type · L16-L27 — type OfficialReceiptFailureClass = | 'test_fail' | 'infra_error' | 'incomplete' | 'timeout' | 'hold' | 'red_ci' | 'builds_failed' | 'allocation_not_full' | 'evidence_sha_mismatch' | 'cancelled' | 'verify_failed';
- OfficialReceiptGates · type · L29-L34 — type OfficialReceiptGates = { hold?: boolean; redCi?: boolean; firstRelease?: boolean; humanStop?: boolean; };
- OfficialReceiptEvidence · type · L36-L55 — type OfficialReceiptEvidence = { /** 官方来源，如 github_api / cloudflare_builds / dly2 */ source: string; /** 证据绑定的 commit SHA（须与 targetSha 一致才可信） */ sha?: string | null; observedAt: string; prNumber?: number | null; prUrl?: string | null; buildUuid?: string | null; versionId?: string | null; versionNumber?: string | null; deploymentId?: string | null; allocationPercent?: number | null; deployCommand?: string | null; jobId?: string | null; logUrl?: string | null; trigger?: 'auto' | 'manual' | null; failureSummary?: string | null; detailUrl?: string | null; };
- OfficialReceiptData · type · L57-L69 — type OfficialReceiptData = { kind: OfficialReceiptKind; repoId: string; targetSha: string; /** 幂等键；重复触发应返回同一 runId */ runId: string; status: OfficialReceiptStatus; evidence?: OfficialReceiptEvidence; gates?: OfficialReceiptGates; failureClass?: OfficialReceiptFailureClass | null; /** 领域附加（release 的 pipeline 摘要、box_test 的 steps 等） */ extras?: Record<string, unknown>; };
- normalizeCommitSha · function · L79-L81 — function normalizeCommitSha(sha: string | null | undefined): string
- evidenceShaMatches · function · L87-L102 — function evidenceShaMatches( targetSha: string | null | undefined, evidenceSha: string | null | undefined, ): boolean
- BindEvidenceResult · type · L104-L111 — type BindEvidenceResult = | { ok: true; evidence: OfficialReceiptEvidence } | { ok: false; code: typeof RECEIPT_ERROR_EVIDENCE_SHA_MISMATCH; message: string; evidence: OfficialReceiptEvidence; };
- bindReceiptEvidence · function · L114-L127 — function bindReceiptEvidence( targetSha: string, evidence: OfficialReceiptEvidence, ): BindEvidenceResult
- isOfficialReceiptTerminalStatus · function · L129-L131 — function isOfficialReceiptTerminalStatus(status: OfficialReceiptStatus): boolean
- anyGateBlocksSuccess · function · L133-L138 — function anyGateBlocksSuccess(gates: OfficialReceiptGates | null | undefined): boolean
- CreateOfficialReceiptInput · type · L140-L149 — type CreateOfficialReceiptInput = { id: string; source: string; data: OfficialReceiptData; wwsummary?: string; wwerror?: WorkerIoError; time?: string; traceparent?: string; tracestate?: string; };
- createOfficialReceiptEnvelope · function · L155-L208 — function createOfficialReceiptEnvelope( input: CreateOfficialReceiptInput, ): WorkerIoEnvelope<OfficialReceiptData>
- officialReceiptIdempotencyKey · function · L211-L217 — function officialReceiptIdempotencyKey( repoId: string, targetSha: string, runId: string, ): string
