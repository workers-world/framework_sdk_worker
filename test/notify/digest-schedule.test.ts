import { describe, expect, it } from 'vitest';
import {
    DIGEST_SCHEDULE_IDS,
    DIGEST_SCHEDULE_LABELS,
    isDigestScheduleId,
} from '../../src/notify/client.js';

describe('digestSchedule contract', () => {
    it('lists four schedule ids', () => {
        expect([...DIGEST_SCHEDULE_IDS]).toEqual(['30m', '1h', '4h', '1d']);
    });

    it('guards valid and invalid ids', () => {
        expect(isDigestScheduleId('30m')).toBe(true);
        expect(isDigestScheduleId('1d')).toBe(true);
        expect(isDigestScheduleId('2h')).toBe(false);
        expect(isDigestScheduleId(30)).toBe(false);
        expect(isDigestScheduleId(undefined)).toBe(false);
        expect(isDigestScheduleId('')).toBe(false);
    });

    it('exposes short labels for Admin', () => {
        expect(DIGEST_SCHEDULE_LABELS['30m']).toBe('30 分钟');
        expect(DIGEST_SCHEDULE_LABELS['1d']).toBe('1 天');
        for (const id of DIGEST_SCHEDULE_IDS) {
            expect(DIGEST_SCHEDULE_LABELS[id].length).toBeGreaterThan(0);
        }
    });
});
