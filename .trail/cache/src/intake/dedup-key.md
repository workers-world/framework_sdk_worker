# src/intake/dedup-key.ts

- normalizeIntakeDedupSegment · function · L14-L16 — function normalizeIntakeDedupSegment(segment: string): string
- joinIntakeDedupKeyParts · function · L19-L24 — function joinIntakeDedupKeyParts(...parts: string[]): string
- IntakeDedupDayBucket · type · L26-L26 — type IntakeDedupDayBucket = { strategy: 'none' } | { strategy: 'shanghai'; date?: string };
- buildIntakeDedupKey · function · L31-L42 — function buildIntakeDedupKey( prefix: string, segments: string[], dayBucket: IntakeDedupDayBucket = { strategy: 'none' }, ): string
