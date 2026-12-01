/**
 * Close-only ZigZag 结构监控引擎（无 I/O）。
 *
 * - 上升起点 = 确认的 swing low；下降起点 = 确认的 swing high
 * - 同向更极值：原点跟着走（重置），不产出事件
 * - 反向走出 reversalPct（可选 ATR×k 下限）→ 确认反转事件
 * - 区间 / 斜率带为可选 AND 过滤器（null = 不过滤）
 */

export type SwingDirection = 'up' | 'down';

/** 已确认拐点方向（对人：上升起点 / 下降起点） */
export type SwingPivotKind = 'up_start' | 'down_start';

export interface SwingBar {
    date: string;
    close: number;
}

export interface SwingRuleParams {
    /** 反转最小百分比（相对极值价），如 0.05 = 5% */
    reversalPct: number;
    /**
     * 可选：用近 atrLookback 日绝对收益均值 × atrMult 作反转距离下限。
     * ≤0 或 null 关闭。
     */
    atrMult?: number | null;
    atrLookback?: number;
    /** 腿斜率下限（相对收益 / bar 数）；null = 不过滤 */
    slopeMin?: number | null;
    /** 腿斜率上限；null = 不过滤 */
    slopeMax?: number | null;
    /**
     * 确认时从极值回撤（或反弹）占前一腿区间的比例须落在 [min,max]。
     * null = 不过滤。
     */
    rangeRetraceMin?: number | null;
    rangeRetraceMax?: number | null;
}

export interface SwingPivot {
    kind: SwingPivotKind;
    /** 确认的拐点日期/价（上升起点=low，下降起点=high） */
    originDate: string;
    originPrice: number;
    /** 确认日（反向走出阈值的那根 bar） */
    confirmDate: string;
    confirmPrice: number;
    /** 前一腿区间 %：|extreme−legStart| / legStart */
    rangePct: number;
    /** 确认腿斜率：(confirm−origin)/origin / nBars */
    slope: number;
    nBars: number;
    /** 是否通过区间/斜率过滤器（未配置过滤器时恒 true） */
    passesFilter: boolean;
}

export interface SwingEngineState {
    direction: SwingDirection | null;
    /** 当前腿起点（上一确认拐点） */
    originDate: string | null;
    originPrice: number | null;
    /** 当前腿对侧极值 */
    extremeDate: string | null;
    extremePrice: number | null;
    lastPivotKey: string | null;
}

export interface SwingScanResult {
    state: SwingEngineState;
    /** 本轮新确认且通过过滤器的事件 */
    events: SwingPivot[];
    /** 本轮确认但被过滤器挡下的拐点（仍更新结构） */
    filteredOut: SwingPivot[];
}

export function emptySwingState(): SwingEngineState {
    return {
        direction: null,
        originDate: null,
        originPrice: null,
        extremeDate: null,
        extremePrice: null,
        lastPivotKey: null,
    };
}

export function swingPivotKey(
    kind: SwingPivotKind,
    originDate: string,
    confirmDate: string,
): string {
    return `${kind}:${originDate}:${confirmDate}`;
}

function absReturn(a: number, b: number): number {
    if (!(a > 0) || !Number.isFinite(a) || !Number.isFinite(b)) {
        return 0;
    }
    return Math.abs(b - a) / a;
}

/** close-only 近似 ATR：近 lookback 根 |Δclose|/prevClose 均值 */
export function approxAtrPct(bars: SwingBar[], endIndex: number, lookback: number): number {
    const lb = Math.max(1, Math.floor(lookback));
    let sum = 0;
    let n = 0;
    for (let i = Math.max(1, endIndex - lb + 1); i <= endIndex; i++) {
        const prev = bars[i - 1]?.close;
        const cur = bars[i]?.close;
        if (prev == null || cur == null || !(prev > 0)) {
            continue;
        }
        sum += Math.abs(cur - prev) / prev;
        n += 1;
    }
    return n > 0 ? sum / n : 0;
}

function reversalNeedPct(
    params: SwingRuleParams,
    bars: SwingBar[],
    endIndex: number,
    extremePrice: number,
): number {
    let need = Math.max(0, params.reversalPct);
    const mult = params.atrMult ?? 0;
    if (mult > 0) {
        const atr = approxAtrPct(bars, endIndex, params.atrLookback ?? 14);
        need = Math.max(need, atr * mult);
    }
    void extremePrice;
    return need;
}

function legSlope(origin: number, end: number, nBars: number): number {
    if (!(origin > 0) || nBars <= 0) {
        return 0;
    }
    return (end - origin) / origin / nBars;
}

function countBarsBetween(bars: SwingBar[], fromDate: string, toDate: string): number {
    let from = -1;
    let to = -1;
    for (let i = 0; i < bars.length; i++) {
        if (bars[i]?.date === fromDate) {
            from = i;
        }
        if (bars[i]?.date === toDate) {
            to = i;
        }
    }
    if (from < 0 || to < 0 || to < from) {
        return 1;
    }
    return Math.max(1, to - from);
}

/**
 * 从极值回撤/反弹占前一腿区间的比例。
 * down_start：从 high 回落 (high−confirm)/(high−legStart)
 * up_start：从 low 反弹 (confirm−low)/(legStart−low)
 */
function computeRetraceRatio(
    kind: SwingPivotKind,
    legStartPrice: number,
    extremePrice: number,
    confirmPrice: number,
): number {
    const span = Math.abs(extremePrice - legStartPrice);
    if (!(span > 0)) {
        return 1;
    }
    if (kind === 'down_start') {
        return Math.min(1, Math.max(0, (extremePrice - confirmPrice) / span));
    }
    return Math.min(1, Math.max(0, (confirmPrice - extremePrice) / span));
}

function passesFilters(
    params: SwingRuleParams,
    pivot: Omit<SwingPivot, 'passesFilter'>,
    legStartPrice: number,
    extremePrice: number,
): boolean {
    if (
        params.slopeMin != null &&
        Number.isFinite(params.slopeMin) &&
        pivot.slope < params.slopeMin
    ) {
        return false;
    }
    if (
        params.slopeMax != null &&
        Number.isFinite(params.slopeMax) &&
        pivot.slope > params.slopeMax
    ) {
        return false;
    }
    const rMin = params.rangeRetraceMin;
    const rMax = params.rangeRetraceMax;
    if (rMin != null || rMax != null) {
        const retrace = computeRetraceRatio(
            pivot.kind,
            legStartPrice,
            extremePrice,
            pivot.confirmPrice,
        );
        if (rMin != null && Number.isFinite(rMin) && retrace < rMin) {
            return false;
        }
        if (rMax != null && Number.isFinite(rMax) && retrace > rMax) {
            return false;
        }
    }
    return true;
}

function makePivot(
    kind: SwingPivotKind,
    originDate: string,
    originPrice: number,
    confirmDate: string,
    confirmPrice: number,
    legStartPrice: number,
    nBars: number,
    params: SwingRuleParams,
): SwingPivot {
    const rangePct = absReturn(legStartPrice, originPrice);
    const slope = legSlope(originPrice, confirmPrice, nBars);
    const base: Omit<SwingPivot, 'passesFilter'> = {
        kind,
        originDate,
        originPrice,
        confirmDate,
        confirmPrice,
        rangePct,
        slope,
        nBars,
    };
    return {
        ...base,
        passesFilter: passesFilters(params, base, legStartPrice, originPrice),
    };
}

/**
 * 对整段 bars 从左到右跑 ZigZag 状态机。
 * 若传入 previous，从该状态接着扫（增量）；否则从空状态开始。
 */
export function scanSwingStructure(
    bars: SwingBar[],
    params: SwingRuleParams,
    previous?: SwingEngineState | null,
): SwingScanResult {
    const state: SwingEngineState = previous ? { ...previous } : emptySwingState();
    const events: SwingPivot[] = [];
    const filteredOut: SwingPivot[] = [];

    if (!Array.isArray(bars) || bars.length === 0) {
        return { state, events, filteredOut };
    }
    if (!(params.reversalPct > 0) && !(params.atrMult != null && params.atrMult > 0)) {
        return { state, events, filteredOut };
    }

    const emit = (pivot: SwingPivot) => {
        const key = swingPivotKey(pivot.kind, pivot.originDate, pivot.confirmDate);
        if (state.lastPivotKey === key) {
            return;
        }
        state.lastPivotKey = key;
        if (pivot.passesFilter) {
            events.push(pivot);
        } else {
            filteredOut.push(pivot);
        }
    };

    for (let i = 0; i < bars.length; i++) {
        const bar = bars[i];
        if (!bar || !Number.isFinite(bar.close) || !(bar.close > 0)) {
            continue;
        }

        if (state.direction == null || state.originPrice == null || state.originDate == null) {
            if (state.originPrice == null) {
                state.originDate = bar.date;
                state.originPrice = bar.close;
                state.extremeDate = bar.date;
                state.extremePrice = bar.close;
                continue;
            }
            if (bar.close > state.originPrice) {
                state.direction = 'up';
                state.extremeDate = bar.date;
                state.extremePrice = bar.close;
            } else if (bar.close < state.originPrice) {
                state.direction = 'down';
                state.extremeDate = bar.date;
                state.extremePrice = bar.close;
            }
            continue;
        }

        const legStartPrice = state.originPrice;
        const need = reversalNeedPct(params, bars, i, state.extremePrice ?? bar.close);

        if (state.direction === 'up') {
            if (state.extremePrice == null || bar.close >= state.extremePrice) {
                state.extremeDate = bar.date;
                state.extremePrice = bar.close;
                continue;
            }
            const drop = absReturn(state.extremePrice, bar.close);
            if (drop >= need && state.extremeDate != null && state.extremePrice != null) {
                const extremeDate = state.extremeDate;
                const extremePrice = state.extremePrice;
                const nBars = countBarsBetween(bars, extremeDate, bar.date);
                const pivot = makePivot(
                    'down_start',
                    extremeDate,
                    extremePrice,
                    bar.date,
                    bar.close,
                    legStartPrice,
                    nBars,
                    params,
                );
                emit(pivot);
                state.direction = 'down';
                state.originDate = extremeDate;
                state.originPrice = extremePrice;
                state.extremeDate = bar.date;
                state.extremePrice = bar.close;
            }
            continue;
        }

        // direction === 'down'
        if (state.extremePrice == null || bar.close <= state.extremePrice) {
            state.extremeDate = bar.date;
            state.extremePrice = bar.close;
            continue;
        }
        const bounce = absReturn(state.extremePrice, bar.close);
        if (bounce >= need && state.extremeDate != null && state.extremePrice != null) {
            const extremeDate = state.extremeDate;
            const extremePrice = state.extremePrice;
            const nBars = countBarsBetween(bars, extremeDate, bar.date);
            const pivot = makePivot(
                'up_start',
                extremeDate,
                extremePrice,
                bar.date,
                bar.close,
                legStartPrice,
                nBars,
                params,
            );
            emit(pivot);
            state.direction = 'up';
            state.originDate = extremeDate;
            state.originPrice = extremePrice;
            state.extremeDate = bar.date;
            state.extremePrice = bar.close;
        }
    }

    return { state, events, filteredOut };
}

/** 仅取「相对 previousLastPivotKey 之后」的新事件（全量重扫后与 snapshot 对齐） */
export function newSwingEventsSince(
    result: SwingScanResult,
    previousLastPivotKey: string | null | undefined,
): SwingPivot[] {
    if (!previousLastPivotKey) {
        return result.events;
    }
    const idx = result.events.findIndex(
        (e) => swingPivotKey(e.kind, e.originDate, e.confirmDate) === previousLastPivotKey,
    );
    if (idx < 0) {
        return result.events;
    }
    return result.events.slice(idx + 1);
}
