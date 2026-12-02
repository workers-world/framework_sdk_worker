/**
 * Asia/Shanghai 薄包装：内部一律走 zoned*(date, TZ_SHANGHAI)。
 * 新代码优先直接调 zoned* 并显式传时区。
 */
import {
    dayStartUnix,
    formatCompactTime12,
    isWeekend,
    pad2,
    secondsUntilNextDay,
    TZ_SHANGHAI,
    zonedClock,
    zonedDateTimeLabel,
    zonedIsoString,
    zonedIsoWeekKey,
    zonedMinuteBucket,
    zonedStamp14,
    zonedTechTime,
    zonedWallClock,
    zonedYmd,
    zonedYmdDash,
    zonedYmPath,
} from './zoned.js';

export { formatCompactTime12, pad2, TZ_SHANGHAI };

/** @deprecated Prefer zoned* with an explicit IANA timeZone; kept for callers that hard-code +8ms. */
export const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;

export function shanghaiYmd(date: Date = new Date()): string {
    return zonedYmd(date, TZ_SHANGHAI);
}

/** YYYY-MM-DD，用于路径前缀、按日去重等 */
export function shanghaiYmdDash(date: Date = new Date()): string {
    return zonedYmdDash(date, TZ_SHANGHAI);
}

/** ISO 8601，固定 +08:00，用于日志与持久化时间戳 */
export function shanghaiIsoString(date: Date = new Date()): string {
    return zonedIsoString(date, TZ_SHANGHAI);
}

/** YYYY/MM，用于 R2 等分层存储路径 */
export function shanghaiYmPath(date: Date = new Date()): string {
    return zonedYmPath(date, TZ_SHANGHAI);
}

export function shanghaiMinuteBucket(date: Date = new Date()): string {
    return zonedMinuteBucket(date, TZ_SHANGHAI);
}

/** 上海时区是否为周六或周日 */
export function isShanghaiWeekend(date: Date = new Date()): boolean {
    return isWeekend(date, TZ_SHANGHAI);
}

/** 距上海时区次日 00:05 秒数（日配额用尽时 defer） */
export function secondsUntilNextShanghaiDay(now: Date = new Date()): number {
    return secondsUntilNextDay(now, TZ_SHANGHAI);
}

/**
 * 上海墙钟时间，格式 `YYYY-MM-DD HH:MM:SS`（无 T、无时区后缀）。
 * 用于 D1 TEXT 时间字段，便于本地后台直接展示。
 */
export function shanghaiWallClock(date: Date = new Date()): string {
    return zonedWallClock(date, TZ_SHANGHAI);
}

/** `YYYY-MM-DD HH:mm`，用于通知正文时间标签 */
export function shanghaiDateTimeLabel(date: Date = new Date()): string {
    return zonedDateTimeLabel(date, TZ_SHANGHAI);
}

/** 上海墙钟紧凑串 `YYYYMMDDHHmmss`，用于 D1 tech_* 审计字段 */
export function shanghaiTechTime(date: Date = new Date()): string {
    return zonedTechTime(date, TZ_SHANGHAI);
}

/** 上海日历下的 ISO 周键 `YYYY-Www` */
export function shanghaiIsoWeekKey(date: Date = new Date()): string {
    return zonedIsoWeekKey(date, TZ_SHANGHAI);
}

/**
 * 上海墙钟分量（数字），供时段/窗口逻辑组合（如 digest 窗口判断）。
 */
export function shanghaiClock(date: Date = new Date()): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
} {
    return zonedClock(date, TZ_SHANGHAI);
}

/** 14 位紧凑时间戳 `YYYYMMDDHHmmss`（shanghaiTechTime 的语义化别名） */
export function shanghaiStamp14(date: Date = new Date()): string {
    return zonedStamp14(date, TZ_SHANGHAI);
}

/**
 * 上海日 `YYYY-MM-DD` 0 点对应的 Unix 秒。
 * 非法/越界（如 2024-02-31、2024-13-01）返回 null，不做日历滚动。
 */
export function shanghaiDayStartUnix(ymd: string | undefined): number | null {
    return dayStartUnix(ymd, TZ_SHANGHAI);
}
