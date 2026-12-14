/**
 * D1/SQLite：大批量 `WHERE id IN (...)` 分片，避免 too many SQL variables（WW-1449）。
 * 默认每片 100；二百级勾选即可踩上限，勿一次塞整表。
 */

export const DEFAULT_SQL_IN_CHUNK = 100;

export function chunkArray<T>(items: readonly T[], chunkSize = DEFAULT_SQL_IN_CHUNK): T[][] {
    const size = Math.max(1, Math.floor(chunkSize));
    if (items.length === 0) {
        return [];
    }
    const out: T[][] = [];
    for (let i = 0; i < items.length; i += size) {
        out.push(items.slice(i, i + size) as T[]);
    }
    return out;
}

/** 对每个 chunk 跑 fn，按序拼接结果。 */
export async function mapInSqlChunks<T, R>(
    items: readonly T[],
    fn: (chunk: readonly T[]) => Promise<R[]>,
    chunkSize = DEFAULT_SQL_IN_CHUNK,
): Promise<R[]> {
    const chunks = chunkArray(items, chunkSize);
    const out: R[] = [];
    for (const chunk of chunks) {
        const part = await fn(chunk);
        out.push(...part);
    }
    return out;
}
