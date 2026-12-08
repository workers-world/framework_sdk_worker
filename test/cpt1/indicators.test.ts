import { describe, expect, it } from 'vitest';
import {
    CPT1_INDICATORS_PATH,
    computeCpt1Indicator,
    computeCpt1IndicatorsBatch,
    cpt1IndicatorPath,
} from '../../src/cpt1/indicators.js';

describe('cpt1/indicators paths', () => {
    it('exports searchable collection path', () => {
        expect(CPT1_INDICATORS_PATH).toBe('/cpt1/v1/indicators');
        expect(cpt1IndicatorPath('rsi')).toBe('/cpt1/v1/indicators/rsi');
        expect(cpt1IndicatorPath('linregslope')).toBe('/cpt1/v1/indicators/linregslope');
    });

    it('rejects alias-style names', () => {
        expect(() => cpt1IndicatorPath('LINEARREG_SLOPE')).toThrow(/invalid/);
        expect(() => cpt1IndicatorPath('linRegSlope')).toThrow(/invalid/);
    });

    it('returns 503 when SVC_CPT1 missing', async () => {
        const res = await computeCpt1Indicator({}, 'rsi', [{ close: 1 }], { length: 14 });
        expect(res.status).toBe(503);
        const batch = await computeCpt1IndicatorsBatch(
            {},
            [{ close: 1 }],
            [{ id: 'a', name: 'rsi', params: { length: 14 } }],
        );
        expect(batch.status).toBe(503);
    });
});
