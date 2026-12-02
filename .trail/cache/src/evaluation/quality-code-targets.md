# src/evaluation/quality-code-targets.ts

- QualitySuspectedLayer · type · L6-L6 — type QualitySuspectedLayer = QualityDiagnosis['suspectedLayer'];
- QualityWorkerRepoMapping · interface · L8-L11 — interface QualityWorkerRepoMapping
- QualityCodeAnchorsRegistry · interface · L13-L21 — interface QualityCodeAnchorsRegistry
- resolveWorkerRepoUrl · function · L24-L34 — function resolveWorkerRepoUrl( service: string, registry: QualityCodeAnchorsRegistry, ): string | undefined
- resolveCodeAnchorPaths · function · L37-L48 — function resolveCodeAnchorPaths( service: string, layer: QualitySuspectedLayer, registry: QualityCodeAnchorsRegistry, ): string[]
- inferSuspectedLayerFromIncident · function · L51-L77 — function inferSuspectedLayerFromIncident( fields: Record<string, string | number | boolean>, ): QualitySuspectedLayer
- githubBlobUrl · function · L79-L82 — function githubBlobUrl(repoUrl: string, filePath: string, ref = 'master'): string
