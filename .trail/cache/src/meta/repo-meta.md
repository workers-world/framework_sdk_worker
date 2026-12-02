# src/meta/repo-meta.ts

- RepoMetaType · type · L31-L31 — type RepoMetaType = (typeof REPO_META_TYPES)[number];
- RepoMeta · interface · L33-L50 — interface RepoMeta
- RepoMetaParseResult · type · L52-L52 — type RepoMetaParseResult = { ok: true; meta: RepoMeta } | { ok: false; reason: string };
- isRecord · function · L54-L56 — function isRecord(value: unknown): value is Record<string, unknown>
- parseDeps · function · L61-L78 — function parseDeps(value: unknown): { ok: true; deps?: string[] } | { ok: false; reason: string }
- parseRepoMeta · function · L84-L121 — function parseRepoMeta(raw: string): RepoMetaParseResult
- parsePipes · function · L123-L160 — function parsePipes( value: unknown, ): { ok: true; pipes?: RepoMeta['pipes'] } | { ok: false; reason: string }
