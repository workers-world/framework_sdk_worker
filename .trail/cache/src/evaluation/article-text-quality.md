# src/evaluation/article-text-quality.ts

- stripAggregatorEmailNoise · function · L54-L83 — function stripAggregatorEmailNoise(text: string): string
- isConsentOrBoilerplateText · function · L85-L101 — function isConsentOrBoilerplateText(text: string): boolean
- isThinArticleBody · function · L103-L126 — function isThinArticleBody(text: string): boolean
- printableRatio · function · L131-L153 — function printableRatio(sample: string): number
- isBinaryOrNonTextContent · function · L155-L174 — function isBinaryOrNonTextContent(text: string): boolean
- isSiteNavigationShell · function · L184-L211 — function isSiteNavigationShell(text: string): boolean
- isUsableExtractedSnippet · function · L213-L231 — function isUsableExtractedSnippet(text: string): boolean
- QualityRejectDetail · type · L233-L233 — type QualityRejectDetail = QualityRejectDetailCode;
- describeQualityReject · function · L239-L263 — function describeQualityReject(text: string): QualityRejectDetailCode
- textBodyMetrics · function · L265-L271 — function textBodyMetrics(text: string): { bodyLen: number; linkCount: number }
- isUsableFetchedText · function · L273-L291 — function isUsableFetchedText(text: string): boolean
