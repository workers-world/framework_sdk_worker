# src/audit-log/client.ts

- MaintenanceLogEntry · interface · L14-L27 — interface MaintenanceLogEntry
- MaintenanceLogRow · interface · L29-L31 — interface MaintenanceLogRow extends MaintenanceLogEntry
- MaintenanceLogQuery · interface · L33-L43 — interface MaintenanceLogQuery
- QueryMaintenanceLogsResult · interface · L45-L50 — interface QueryMaintenanceLogsResult
- WriteLogResult · interface · L52-L56 — interface WriteLogResult
- rowFromDb · function · L58-L75 — function rowFromDb(raw: Record<string, unknown>): MaintenanceLogRow
- writeMaintenanceLog · function · L77-L117 — async function writeMaintenanceLog( logger: Fetcher | undefined, token: SecretLike | undefined, entry: MaintenanceLogEntry, ): Promise<WriteLogResult>
- writeMaintenanceLogAsync · function · L123-L144 — function writeMaintenanceLogAsync( logger: Fetcher | undefined, token: SecretLike | undefined, entry: MaintenanceLogEntry, ctx?: Pick<ExecutionContext, 'waitUntil'>, ): void
- queryMaintenanceLogs · function · L147-L216 — async function queryMaintenanceLogs( logger: Fetcher | undefined, token: SecretLike | undefined, query: MaintenanceLogQuery, ): Promise<QueryMaintenanceLogsResult>
- queryMaintenanceLogsSince · function · L219-L262 — async function queryMaintenanceLogsSince( logger: Fetcher | undefined, token: SecretLike | undefined, query: Omit<MaintenanceLogQuery, 'afterId' | 'limit'>, pageSize = 100, ): Promise<{ ok: boolean; rows: MaintenanceLogRow[]; error?: string }>
