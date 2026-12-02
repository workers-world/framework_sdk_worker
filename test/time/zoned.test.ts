import { describe, expect, it } from 'vitest';
import {
    dayStartUnix,
    isWeekend,
    secondsUntilNextDay,
    TZ_SHANGHAI,
    TZ_UTC,
    zonedClock,
    zonedIsoString,
    zonedIsoWeekKey,
    zonedWallClock,
    zonedYmdDash,
} from '../../src/time/zoned.js';

describe('zoned time (IANA)', () => {
    const sample = new Date('2026-01-15T10:00:00Z');

    it('formats Shanghai wall clock via explicit TZ', () => {
        expect(zonedYmdDash(sample, TZ_SHANGHAI)).toBe('2026-01-15');
        expect(zonedIsoString(sample, TZ_SHANGHAI)).toBe('2026-01-15T18:00:00+08:00');
        expect(zonedWallClock(sample, TZ_SHANGHAI)).toBe('2026-01-15 18:00:00');
        expect(zonedClock(sample, TZ_SHANGHAI)).toEqual({
            year: 2026,
            month: 1,
            day: 15,
            hour: 18,
            minute: 0,
            second: 0,
        });
    });

    it('uses America/New_York offset including DST', () => {
        // 2026-03-08 US spring-forward; 12:00Z → 08:00 EDT (UTC-4)
        const dst = new Date('2026-03-08T12:00:00Z');
        expect(zonedIsoString(dst, 'America/New_York')).toBe('2026-03-08T08:00:00-04:00');
        expect(zonedWallClock(dst, 'America/New_York')).toBe('2026-03-08 08:00:00');

        // 2026-01-15 EST (UTC-5)
        expect(zonedIsoString(sample, 'America/New_York')).toBe('2026-01-15T05:00:00-05:00');
    });

    it('formats UTC with Z-style +00:00 offset from Temporal', () => {
        expect(zonedIsoString(sample, TZ_UTC)).toBe('2026-01-15T10:00:00+00:00');
        expect(zonedYmdDash(sample, TZ_UTC)).toBe('2026-01-15');
    });

    it('dayStartUnix rejects impossible dates and respects zone', () => {
        expect(dayStartUnix('2026-07-18', TZ_SHANGHAI)).toBe(
            Math.floor(Date.UTC(2026, 6, 18) / 1000) - 8 * 3600,
        );
        expect(dayStartUnix('2026-02-31', TZ_SHANGHAI)).toBeNull();
        expect(dayStartUnix('2026-13-01', TZ_SHANGHAI)).toBeNull();
        expect(dayStartUnix(undefined, TZ_SHANGHAI)).toBeNull();
    });

    it('ISO week uses the zone calendar', () => {
        // 2026-01-05 Monday Shanghai → 2026-W02
        expect(zonedIsoWeekKey(new Date('2026-01-05T00:00:00+08:00'), TZ_SHANGHAI)).toBe(
            '2026-W02',
        );
        // 2026-01-01 Thursday Shanghai → 2026-W01
        expect(zonedIsoWeekKey(new Date('2026-01-01T00:00:00+08:00'), TZ_SHANGHAI)).toBe(
            '2026-W01',
        );
    });

    it('weekend and next-day defer use Temporal day boundaries', () => {
        expect(isWeekend(new Date('2026-08-01T12:00:00+08:00'), TZ_SHANGHAI)).toBe(true);
        expect(isWeekend(new Date('2026-07-31T12:00:00+08:00'), TZ_SHANGHAI)).toBe(false);
        // 18:00 SH → 6h to midnight + 5min = 21900s
        expect(secondsUntilNextDay(sample, TZ_SHANGHAI)).toBe(21900);
    });

    it('rejects invalid IANA timeZone', () => {
        expect(() => zonedYmdDash(sample, 'Not/AZone')).toThrow(/invalid timeZone/);
    });
});
