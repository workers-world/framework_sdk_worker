/**
 * Minimal Temporal ambient for SDK time (TS 5.x / ES2022 lib has no Temporal).
 * Public package .d.ts does not re-export Temporal; consumers stay Date-only.
 */
declare namespace Temporal {
    class Instant {
        static fromEpochMilliseconds(epochMilliseconds: number): Instant;
        readonly epochMilliseconds: number;
        toZonedDateTimeISO(timeZone: string): ZonedDateTime;
    }

    class PlainDate {
        static from(
            item: string | { year: number; month: number; day: number },
            options?: { overflow?: 'constrain' | 'reject' },
        ): PlainDate;
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly weekOfYear: number | undefined;
        readonly yearOfWeek: number | undefined;
        toZonedDateTime(item: {
            timeZone: string;
            plainTime?: string | { hour?: number; minute?: number; second?: number };
        }): ZonedDateTime;
    }

    class ZonedDateTime {
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly hour: number;
        readonly minute: number;
        readonly second: number;
        readonly dayOfWeek: number;
        readonly offset: string;
        readonly epochMilliseconds: number;
        toPlainDate(): PlainDate;
        startOfDay(): ZonedDateTime;
        add(duration: {
            years?: number;
            months?: number;
            weeks?: number;
            days?: number;
            hours?: number;
            minutes?: number;
            seconds?: number;
        }): ZonedDateTime;
    }

    const Now: {
        instant(): Instant;
    };
}

declare var Temporal: typeof Temporal;
