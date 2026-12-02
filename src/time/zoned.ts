/**
 * IANA 时区墙钟工具（Temporal）。
 * timeZone 必传，无默认；上海等业务偏好用 TZ_* 常量或包装函数传入。
 */
export const TZ_SHANGHAI = 'Asia/Shanghai';
export const TZ_UTC = 'UTC';

export function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

function requireTemporal(): typeof Temporal {
    const t = (globalThis as { Temporal?: typeof Temporal }).Temporal;
    if (!t) {
        throw new Error(
            'framework_sdk_worker/time requires Temporal (compatibility_date >= 2026-12-01 or compatibility_flags = ["temporal"])',
        );
    }
    return t;
}

function toZoned(date: Date, timeZone: string): Temporal.ZonedDateTime {
    const TemporalApi = requireTemporal();
    try {
        return TemporalApi.Instant.fromEpochMilliseconds(date.getTime()).toZonedDateTimeISO(
            timeZone,
        );
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        throw new Error(`framework_sdk_worker/time invalid timeZone "${timeZone}": ${msg}`);
    }
}

function zonedParts(date: Date, timeZone: string) {
    const z = toZoned(date, timeZone);
    return {
        year: pad2(z.year),
        month: pad2(z.month),
        day: pad2(z.day),
        hour: pad2(z.hour),
        minute: pad2(z.minute),
        second: pad2(z.second),
        offset: z.offset,
    };
}

export function zonedClock(
    date: Date,
    timeZone: string,
): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
} {
    const z = toZoned(date, timeZone);
    return {
        year: z.year,
        month: z.month,
        day: z.day,
        hour: z.hour,
        minute: z.minute,
        second: z.second,
    };
}

export function zonedYmd(date: Date, timeZone: string): string {
    const { year, month, day } = zonedParts(date, timeZone);
    return `${year}${month}${day}`;
}

/** YYYY-MM-DD */
export function zonedYmdDash(date: Date, timeZone: string): string {
    const { year, month, day } = zonedParts(date, timeZone);
    return `${year}-${month}-${day}`;
}

/** ISO 8601 秒精度 + 该时区 offset（勿带 [IANA] 后缀） */
export function zonedIsoString(date: Date, timeZone: string): string {
    const { year, month, day, hour, minute, second, offset } = zonedParts(date, timeZone);
    return `${year}-${month}-${day}T${hour}:${minute}:${second}${offset}`;
}

/** YYYY/MM，用于 R2 等分层路径 */
export function zonedYmPath(date: Date, timeZone: string): string {
    const { year, month } = zonedParts(date, timeZone);
    return `${year}/${month}`;
}

export function zonedMinuteBucket(date: Date, timeZone: string): string {
    const { year, month, day, hour, minute } = zonedParts(date, timeZone);
    return `${year}${month}${day}${hour}${minute}`;
}

/** `YYYY-MM-DD HH:MM:SS`（无 T、无 offset） */
export function zonedWallClock(date: Date, timeZone: string): string {
    const { year, month, day, hour, minute, second } = zonedParts(date, timeZone);
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

/** `YYYY-MM-DD HH:mm` */
export function zonedDateTimeLabel(date: Date, timeZone: string): string {
    const { year, month, day, hour, minute } = zonedParts(date, timeZone);
    return `${year}-${month}-${day} ${hour}:${minute}`;
}

/** 紧凑 `YYYYMMDDHHmmss` */
export function zonedTechTime(date: Date, timeZone: string): string {
    const { year, month, day, hour, minute, second } = zonedParts(date, timeZone);
    return `${year}${month}${day}${hour}${minute}${second}`;
}

export function zonedStamp14(date: Date, timeZone: string): string {
    return zonedTechTime(date, timeZone);
}

/** 该时区日历下的 ISO 周键 `YYYY-Www` */
export function zonedIsoWeekKey(date: Date, timeZone: string): string {
    const plain = toZoned(date, timeZone).toPlainDate();
    const week = plain.weekOfYear;
    const year = plain.yearOfWeek;
    if (week == null || year == null) {
        throw new Error('framework_sdk_worker/time: ISO week unavailable for calendar');
    }
    return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Temporal dayOfWeek：Mon=1 … Sun=7 */
export function isWeekend(date: Date, timeZone: string): boolean {
    const dow = toZoned(date, timeZone).dayOfWeek;
    return dow === 6 || dow === 7;
}

/** 距该时区次日 00:05 的秒数（日配额 defer） */
export function secondsUntilNextDay(now: Date, timeZone: string, bufferMin = 5): number {
    const z = toZoned(now, timeZone);
    const next = z.startOfDay().add({ days: 1, minutes: bufferMin });
    return Math.max(1, Math.ceil((next.epochMilliseconds - z.epochMilliseconds) / 1000));
}

/**
 * 该时区日 `YYYY-MM-DD` 0 点对应的 Unix 秒。
 * 非法/越界日期返回 null（overflow: reject），不做日历滚动。
 */
export function dayStartUnix(ymd: string | undefined, timeZone: string): number | null {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
        return null;
    }
    const TemporalApi = requireTemporal();
    try {
        const plain = TemporalApi.PlainDate.from(ymd, { overflow: 'reject' });
        const start = plain.toZonedDateTime({ timeZone });
        return Math.floor(start.epochMilliseconds / 1000);
    } catch {
        return null;
    }
}

/**
 * 12 位紧凑时间 `YYYYMMDDHHmm` → `YYYY-MM-DD HH:mm`。
 * 长度不符返回 undefined。
 */
export function formatCompactTime12(compact?: string | null): string | undefined {
    if (compact?.length !== 12) {
        return undefined;
    }
    return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)} ${compact.slice(8, 10)}:${compact.slice(10, 12)}`;
}
