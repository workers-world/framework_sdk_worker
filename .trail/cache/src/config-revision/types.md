# src/config-revision/types.ts

- ConfigRevisionSource · type · L7-L7 — type ConfigRevisionSource = 'put' | 'restore' | (string & {});
- ConfigRevisionMeta · interface · L9-L15 — interface ConfigRevisionMeta
- ConfigRevisionDetail · interface · L17-L22 — interface ConfigRevisionDetail extends ConfigRevisionMeta
- RecordPreviousInput · interface · L24-L31 — interface RecordPreviousInput
- ConfigRevisionStoreOptions · interface · L33-L44 — interface ConfigRevisionStoreOptions
- ConfigRevisionStore · interface · L46-L51 — interface ConfigRevisionStore
- recordPrevious · method · L47-L47 — recordPrevious(input: RecordPreviousInput): Promise<number>
- listMeta · method · L48-L48 — listMeta(namespace: string, limit?: number): Promise<ConfigRevisionMeta[]>
- get · method · L49-L49 — get(namespace: string, id: number): Promise<ConfigRevisionDetail | null>
- requireGet · method · L50-L50 — requireGet(namespace: string, id: number): Promise<ConfigRevisionDetail>
- SaveWithRevisionInput · interface · L53-L64 — interface SaveWithRevisionInput<T>
