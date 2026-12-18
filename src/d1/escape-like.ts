/**
 * LIKE 关键字转义：\ % _。
 *
 * 注意：SQLite 的 LIKE 默认没有转义字符——调用方 SQL 必须显式声明
 * `ESCAPE '\'` 才能让本函数的转义生效：
 *
 *   WHERE name LIKE ? ESCAPE '\'
 *
 * 用户输入拼接 LIKE 前必须经过本函数；等值比较请直接用参数绑定。
 */
export function escapeLike(kw: string): string {
    return kw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * D1/SQLite 单条 LIKE/GLOB pattern 约 ≤50 字节，否则
 * `LIKE or GLOB pattern too complex`。contains 形态再预留两侧 `%`。
 */
export const LIKE_CONTAINS_MAX_BYTES = 46;

const textEncoder = new TextEncoder();

/**
 * 构造 `LIKE ? ESCAPE '\'` 的 contains 绑定值：`%escaped%`。
 * 按 UTF-8 码点从前截断 needle，使 escape 后整段 pattern ≤ maxBytes。
 */
export function likeContainsPattern(
    kw: string,
    maxBytes: number = LIKE_CONTAINS_MAX_BYTES,
): string {
    const trimmed = kw.trim();
    if (!trimmed) {
        return '%%';
    }
    let accepted = '';
    let pattern = '%%';
    for (const ch of trimmed) {
        const candidate = accepted + ch;
        const next = `%${escapeLike(candidate)}%`;
        if (textEncoder.encode(next).byteLength > maxBytes) {
            break;
        }
        accepted = candidate;
        pattern = next;
    }
    return pattern;
}

/** D1/SQLite：`LIKE or GLOB pattern too complex` */
export function isLikePatternTooComplexError(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err);
    return /LIKE or GLOB pattern too complex/i.test(msg);
}
