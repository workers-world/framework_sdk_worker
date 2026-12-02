# src/config-revision/d1-store.ts

- assertIdent · function · L19-L24 — function assertIdent(name: string, label: string): string
- rowToMeta · function · L26-L34 — function rowToMeta(row: Record<string, unknown>): ConfigRevisionMeta
- createConfigRevisionStore · function · L37-L146 — function createConfigRevisionStore( options: ConfigRevisionStoreOptions, ): ConfigRevisionStore
- recordPrevious · function · L77-L105 — async function recordPrevious(input: RecordPreviousInput): Promise<number>
- listMeta · function · L107-L115 — async function listMeta(namespace: string, limit = keep): Promise<ConfigRevisionMeta[]>
- get · function · L117-L135 — async function get(namespace: string, id: number): Promise<ConfigRevisionDetail | null>
- requireGet · function · L137-L143 — async function requireGet(namespace: string, id: number): Promise<ConfigRevisionDetail>
