# src/desk/sector-profiles.ts

- SectorProfile · type · L6-L13 — type SectorProfile = { sectorCode: string; displayName: string; lexicon: string[]; worldviewThemeId?: string; promptFragment?: string; deskUnderlyingFilter?: string[]; };
- listSectorProfiles · function · L17-L19 — function listSectorProfiles(): readonly SectorProfile[]
- getSectorProfile · function · L21-L24 — function getSectorProfile(sectorCode: string): SectorProfile | undefined
- matchSectorsInQuestion · function · L27-L43 — function matchSectorsInQuestion(question: string): string[]
- sectorLexicon · function · L45-L47 — function sectorLexicon(sectorCode: string): string[]
