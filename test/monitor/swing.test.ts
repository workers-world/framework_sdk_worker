import { describe, expect, it } from 'vitest';
import {
    emptySwingState,
    newSwingEventsSince,
    type SwingBar,
    scanSwingStructure,
    swingPivotKey,
} from '../../src/monitor/swing.js';

function bars(closes: number[], start = '2026-01-01'): SwingBar[] {
    const base = Date.parse(`${start}T00:00:00Z`);
    return closes.map((close, i) => {
        const d = new Date(base + i * 86400000);
        const ymd = d.toISOString().slice(0, 10);
        return { date: ymd, close };
    });
}

describe('scanSwingStructure', () => {
    it('extends same-direction extreme without emitting', () => {
        // 单调上涨，从不回撤 5% → 无事件
        const r = scanSwingStructure(bars([100, 101, 102, 105, 110]), { reversalPct: 0.05 });
        expect(r.events).toEqual([]);
        expect(r.filteredOut).toEqual([]);
        expect(r.state.direction).toBe('up');
        expect(r.state.extremePrice).toBe(110);
    });

    it('confirms down_start after enough drop from high', () => {
        // 100→120 再跌到 114（从 120 跌 5%）
        const series = bars([100, 110, 120, 118, 114]);
        const r = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(r.events).toHaveLength(1);
        expect(r.events[0]?.kind).toBe('down_start');
        expect(r.events[0]?.originPrice).toBe(120);
        expect(r.state.direction).toBe('down');
        expect(r.state.originPrice).toBe(120);
    });

    it('confirms up_start after enough bounce from low', () => {
        const series = bars([100, 90, 80, 82, 84]); // 从 80 反弹 5%
        const r = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(r.events.some((e) => e.kind === 'up_start')).toBe(true);
        const up = r.events.find((e) => e.kind === 'up_start');
        expect(up?.originPrice).toBe(80);
        expect(r.state.direction).toBe('up');
    });

    it('emits alternating pivots on a zigzag path', () => {
        // up to 120, down to 100 (-16.7%), up to 115 (+15%)
        const series = bars([100, 110, 120, 110, 100, 108, 115]);
        const r = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(r.events.length).toBeGreaterThanOrEqual(2);
        expect(r.events[0]?.kind).toBe('down_start');
        expect(r.events[1]?.kind).toBe('up_start');
    });

    it('filters by slope band', () => {
        const series = bars([100, 110, 120, 114]);
        const open = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(open.events.length).toBe(1);

        const filtered = scanSwingStructure(series, {
            reversalPct: 0.05,
            slopeMin: 1, // 不可能达到的斜率
        });
        expect(filtered.events).toEqual([]);
        expect(filtered.filteredOut.length).toBe(1);
        // 结构仍更新
        expect(filtered.state.direction).toBe('down');
    });

    it('filters by range retrace band', () => {
        // 从 100→120 再只回撤到 114（回撤 6/20=0.3）
        const series = bars([100, 110, 120, 114]);
        const ok = scanSwingStructure(series, {
            reversalPct: 0.05,
            rangeRetraceMin: 0.2,
            rangeRetraceMax: 0.5,
        });
        expect(ok.events.length).toBe(1);

        const blocked = scanSwingStructure(series, {
            reversalPct: 0.05,
            rangeRetraceMin: 0.8,
            rangeRetraceMax: 1,
        });
        expect(blocked.events).toEqual([]);
        expect(blocked.filteredOut.length).toBe(1);
    });

    it('accepts empty bars', () => {
        const r = scanSwingStructure([], { reversalPct: 0.05 });
        expect(r.state).toEqual(emptySwingState());
        expect(r.events).toEqual([]);
    });
});

describe('newSwingEventsSince', () => {
    it('returns all when no previous key', () => {
        const series = bars([100, 120, 114, 100, 106]);
        const r = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(newSwingEventsSince(r, null)).toEqual(r.events);
    });

    it('slices after previous key', () => {
        const series = bars([100, 120, 114, 100, 106]);
        const r = scanSwingStructure(series, { reversalPct: 0.05 });
        expect(r.events.length).toBeGreaterThanOrEqual(2);
        const first = r.events[0];
        if (!first) {
            throw new Error('expected first event');
        }
        const key = swingPivotKey(first.kind, first.originDate, first.confirmDate);
        const next = newSwingEventsSince(r, key);
        expect(next).toEqual(r.events.slice(1));
    });
});
