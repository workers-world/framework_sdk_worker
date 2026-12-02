# src/observability/quality-sample.ts

- QualitySloDataset · interface · L24-L30 — interface QualitySloDataset
- writeDataPoint · method · L25-L29 — writeDataPoint(event?: { indexes?: Array<ArrayBuffer | string | null>; blobs?: Array<ArrayBuffer | string | null>; doubles?: number[]; }): void
- QualitySample · interface · L32-L42 — interface QualitySample
- clipBytes · function · L44-L51 — function clipBytes(value: string, maxBytes: number): string
- clipChars · function · L53-L56 — function clipChars(value: string, maxChars: number): string
- finiteNonNeg · function · L58-L63 — function finiteNonNeg(n: number): number
- recordQualitySample · function · L68-L94 — function recordQualitySample( dataset: QualitySloDataset | undefined | null, sample: QualitySample, ): void
