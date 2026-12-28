/**
 * Workers Observability Query Builder 请求体（平台算 Top-N / p95 / count）。
 * 上游：orchestrator 优化日报、error burst。
 * 下游：POST .../workers/observability/telemetry/query view=calculations。
 * 不变量：不在本模块做分位数；只组请求、解析平台 aggregates。
 */

export const DEFAULT_WALL_KEY = '$workers.wallTimeMs';
export const DEFAULT_CPU_KEY = '$workers.cpuTimeMs';
export const DEFAULT_SCRIPT_KEY = '$workers.scriptName';
export const DEFAULT_PATH_KEY = '$workers.event.request.path';
export const DEFAULT_MESSAGE_KEY = '$metadata.message';
export const DEFAULT_LEVEL_KEY = '$metadata.level';

export type WaitHint = 'io' | 'cpu' | 'mixed';
export type CompareHint = 'regression' | 'chronic' | 'improved' | 'unknown';

export interface MetricCell {
    source: 'workers_observability';
    name: 'wall_time_ms';
    dims: { script: string; path?: string };
    window: { from: string; to: string };
    stats: { n: number; p95?: number; max?: number; cpuP50?: number };
    waitHint: WaitHint;
    fingerprint: string;
    compare: CompareHint;
}

export interface TelemetryCalc {
    operator: string;
    alias: string;
    key?: string;
    keyType?: 'string' | 'number' | 'boolean';
}

export interface CalculationAggregate {
    value?: number;
    count?: number;
    groups?: Array<{ key: string; value: string | number | boolean }>;
}

export interface CalculationResult {
    alias?: string;
    calculation?: string;
    aggregates?: CalculationAggregate[];
}

function calc(
    operator: string,
    alias: string,
    key: string,
    keyType: 'string' | 'number',
): TelemetryCalc {
    return { operator, alias, key, keyType };
}

export function buildLatencyTopNQuery(input: {
    fromMs: number;
    toMs: number;
    limit?: number;
    minCount?: number;
    pathKey?: string;
}): Record<string, unknown> {
    const pathKey = input.pathKey?.trim() || DEFAULT_PATH_KEY;
    const minCount = input.minCount ?? 20;
    return {
        queryId: 'opt-latency-topn',
        view: 'calculations',
        compare: true,
        ignoreSeries: true,
        limit: input.limit ?? 20,
        timeframe: { from: input.fromMs, to: input.toMs },
        parameters: {
            datasets: [],
            filterCombination: 'and',
            filters: [],
            calculations: [
                calc('count', 'n', DEFAULT_WALL_KEY, 'number'),
                calc('p95', 'wall_p95', DEFAULT_WALL_KEY, 'number'),
                calc('max', 'wall_max', DEFAULT_WALL_KEY, 'number'),
                calc('median', 'cpu_p50', DEFAULT_CPU_KEY, 'number'),
            ],
            groupBys: [
                { type: 'string', value: DEFAULT_SCRIPT_KEY },
                { type: 'string', value: pathKey },
            ],
            havings: [{ key: 'n', operation: 'gte', value: minCount }],
            orderBy: { value: 'wall_p95', order: 'desc' },
        },
    };
}

export function buildErrorBurstCalculationsQuery(input: {
    fromMs: number;
    toMs: number;
    threshold: number;
    limit?: number;
}): Record<string, unknown> {
    return {
        queryId: 'ops-error-burst',
        view: 'calculations',
        compare: false,
        ignoreSeries: true,
        limit: input.limit ?? 50,
        timeframe: { from: input.fromMs, to: input.toMs },
        parameters: {
            datasets: [],
            filterCombination: 'and',
            filters: [
                {
                    key: DEFAULT_LEVEL_KEY,
                    operation: 'eq',
                    type: 'string',
                    value: 'error',
                },
            ],
            calculations: [calc('count', 'n', DEFAULT_MESSAGE_KEY, 'string')],
            groupBys: [
                { type: 'string', value: DEFAULT_SCRIPT_KEY },
                { type: 'string', value: DEFAULT_MESSAGE_KEY },
            ],
            havings: [{ key: 'n', operation: 'gte', value: input.threshold }],
            orderBy: { value: 'n', order: 'desc' },
        },
    };
}

/** 平台 view=traces 摘要字段（官方 Telemetry Query API；勿自算 span 树） */
export const TRACE_DURATION_KEY = 'traceDurationMs';
export const TRACE_SPANS_KEY = 'spans';

export interface TraceSummary {
    traceId: string;
    spans: number;
    traceDurationMs: number;
    rootSpanName?: string;
    rootTransactionName?: string;
    service?: string[];
    errors?: string[];
    /** 平台可能附带的 hop；与 invocationIdsFromTelemetry 兼容 */
    invocationId?: string;
    requestId?: string;
}

export function buildSlowTraceQuery(input: {
    fromMs: number;
    toMs: number;
    script?: string;
    path?: string;
    pathKey?: string;
    limit?: number;
    /** 平台摘要 duration 地板；写入 filter（键不稳时仍靠响应侧 filterSlowComplexTraces） */
    minDurationMs?: number;
    /** 平台摘要 spans 地板 */
    minSpans?: number;
    /** 是否尝试在 query 上 AND duration/spans filter（默认 true） */
    applyPlatformFilters?: boolean;
    queryId?: string;
    orderBy?: string;
}): Record<string, unknown> {
    const filters: Array<Record<string, string | number>> = [];
    if (input.script) {
        filters.push({
            key: DEFAULT_SCRIPT_KEY,
            operation: 'eq',
            type: 'string',
            value: input.script,
        });
    }
    if (input.path) {
        filters.push({
            key: input.pathKey?.trim() || DEFAULT_PATH_KEY,
            operation: 'eq',
            type: 'string',
            value: input.path,
        });
    }
    const applyPlatform = input.applyPlatformFilters !== false;
    if (applyPlatform && input.minDurationMs != null && input.minDurationMs > 0) {
        filters.push({
            key: TRACE_DURATION_KEY,
            operation: 'gte',
            type: 'number',
            value: input.minDurationMs,
        });
    }
    if (applyPlatform && input.minSpans != null && input.minSpans > 0) {
        filters.push({
            key: TRACE_SPANS_KEY,
            operation: 'gte',
            type: 'number',
            value: input.minSpans,
        });
    }
    return {
        queryId: input.queryId ?? 'opt-latency-traces',
        view: 'traces',
        limit: input.limit ?? 5,
        timeframe: { from: input.fromMs, to: input.toMs },
        parameters: {
            datasets: [],
            filterCombination: 'and',
            filters,
            orderBy: {
                value: input.orderBy?.trim() || TRACE_DURATION_KEY,
                order: 'desc',
            },
        },
    };
}

function asFiniteNumber(value: unknown): number | undefined {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) {
        return undefined;
    }
    return n;
}

function asNonEmptyString(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
}

/** 从 view=traces 响应解析平台摘要（读 spans / traceDurationMs，不 walk 树） */
export function parseTraceSummaries(result: unknown): TraceSummary[] {
    const root =
        result && typeof result === 'object' ? (result as Record<string, unknown>) : undefined;
    const list = Array.isArray(root?.traces) ? root.traces : Array.isArray(result) ? result : [];
    const out: TraceSummary[] = [];
    for (const item of list) {
        if (!item || typeof item !== 'object') {
            continue;
        }
        const rec = item as Record<string, unknown>;
        const spans = asFiniteNumber(rec.spans);
        const duration = asFiniteNumber(rec.traceDurationMs) ?? asFiniteNumber(rec.traceDuration);
        const traceId =
            asNonEmptyString(rec.traceId) ??
            asNonEmptyString(rec.invocationId) ??
            asNonEmptyString(rec.requestId);
        if (spans == null || duration == null || !traceId) {
            continue;
        }
        const service = Array.isArray(rec.service)
            ? rec.service.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            : undefined;
        const errors = Array.isArray(rec.errors)
            ? rec.errors.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            : undefined;
        out.push({
            traceId,
            spans,
            traceDurationMs: duration,
            ...(asNonEmptyString(rec.rootSpanName)
                ? { rootSpanName: asNonEmptyString(rec.rootSpanName) }
                : {}),
            ...(asNonEmptyString(rec.rootTransactionName)
                ? { rootTransactionName: asNonEmptyString(rec.rootTransactionName) }
                : {}),
            ...(service && service.length > 0 ? { service } : {}),
            ...(errors && errors.length > 0 ? { errors } : {}),
            ...(asNonEmptyString(rec.invocationId)
                ? { invocationId: asNonEmptyString(rec.invocationId) }
                : {}),
            ...(asNonEmptyString(rec.requestId)
                ? { requestId: asNonEmptyString(rec.requestId) }
                : {}),
        });
    }
    return out;
}

/** AND：耗时高且 span 多（平台字段） */
export function matchesSlowComplexTrace(
    summary: TraceSummary,
    input: { minDurationMs: number; minSpans: number },
): boolean {
    return summary.traceDurationMs >= input.minDurationMs && summary.spans >= input.minSpans;
}

export function filterSlowComplexTraces(
    summaries: TraceSummary[],
    input: { minDurationMs: number; minSpans: number; limit?: number },
): TraceSummary[] {
    const filtered = summaries.filter((s) => matchesSlowComplexTrace(s, input));
    filtered.sort((a, b) => {
        if (b.traceDurationMs !== a.traceDurationMs) {
            return b.traceDurationMs - a.traceDurationMs;
        }
        return b.spans - a.spans;
    });
    if (input.limit != null && input.limit > 0) {
        return filtered.slice(0, input.limit);
    }
    return filtered;
}

/**
 * 日报 exemplar：优先 AND 命中；不足时回填 duration 最高（允许 spans 低），避免只剩空格。
 */
export function pickTraceExemplars(
    summaries: TraceSummary[],
    input: { minDurationMs: number; minSpans: number; limit: number },
): TraceSummary[] {
    const limit = Math.max(1, input.limit);
    const complex = filterSlowComplexTraces(summaries, {
        minDurationMs: input.minDurationMs,
        minSpans: input.minSpans,
        limit,
    });
    if (complex.length >= limit) {
        return complex;
    }
    const seen = new Set(complex.map((t) => t.traceId));
    const byDuration = [...summaries].sort((a, b) => b.traceDurationMs - a.traceDurationMs);
    for (const row of byDuration) {
        if (complex.length >= limit) {
            break;
        }
        if (seen.has(row.traceId)) {
            continue;
        }
        if (row.traceDurationMs < input.minDurationMs) {
            continue;
        }
        seen.add(row.traceId);
        complex.push(row);
    }
    return complex;
}

function groupKey(groups: CalculationAggregate['groups']): string {
    return (groups ?? [])
        .map((g) => `${g.key}=${String(g.value)}`)
        .sort((a, b) => a.localeCompare(b))
        .join('\0');
}

function dim(groups: CalculationAggregate['groups'], key: string): string {
    const hit = (groups ?? []).find((g) => g.key === key);
    return hit == null ? '' : String(hit.value);
}

function indexCalcs(
    rows: CalculationResult[] | undefined,
): Map<string, Map<string, CalculationAggregate>> {
    const out = new Map<string, Map<string, CalculationAggregate>>();
    for (const row of rows ?? []) {
        const alias = row.alias || row.calculation || '';
        if (!alias) {
            continue;
        }
        const map = new Map<string, CalculationAggregate>();
        for (const agg of row.aggregates ?? []) {
            map.set(groupKey(agg.groups), agg);
        }
        out.set(alias, map);
    }
    return out;
}

export function waitHintOf(wallP95: number | undefined, cpuP50: number | undefined): WaitHint {
    if (wallP95 == null || cpuP50 == null || wallP95 <= 0) {
        return 'mixed';
    }
    if (cpuP50 >= wallP95 * 0.6) {
        return 'cpu';
    }
    if (wallP95 >= cpuP50 * 3) {
        return 'io';
    }
    return 'mixed';
}

export function compareHintOf(
    current: number | undefined,
    previous: number | undefined,
    floorMs: number,
): CompareHint {
    if (current == null || previous == null || previous <= 0) {
        return current != null && current >= floorMs ? 'chronic' : 'unknown';
    }
    if (current >= previous * 1.3 && current >= floorMs) {
        return 'regression';
    }
    if (current >= floorMs && previous >= floorMs) {
        return 'chronic';
    }
    if (current < previous * 0.8) {
        return 'improved';
    }
    return 'unknown';
}

export function cellsFromCalculations(input: {
    calculations?: CalculationResult[];
    compare?: CalculationResult[];
    window: { from: string; to: string };
    scriptKey?: string;
    pathKey?: string;
    floorMs?: number;
}): MetricCell[] {
    const scriptKey = input.scriptKey ?? DEFAULT_SCRIPT_KEY;
    const pathKey = input.pathKey ?? DEFAULT_PATH_KEY;
    const floor = input.floorMs ?? 800;
    const current = indexCalcs(input.calculations);
    const previous = indexCalcs(input.compare);
    const nMap = current.get('n');
    const p95Map = current.get('wall_p95');
    const maxMap = current.get('wall_max');
    const cpuMap = current.get('cpu_p50');
    const prevP95 = previous.get('wall_p95');
    const keys = new Set<string>([...(nMap?.keys() ?? []), ...(p95Map?.keys() ?? [])]);
    const cells: MetricCell[] = [];
    for (const key of keys) {
        const groups = nMap?.get(key)?.groups ?? p95Map?.get(key)?.groups;
        const script = dim(groups, scriptKey);
        if (!script) {
            continue;
        }
        const path = dim(groups, pathKey);
        const n = Number(nMap?.get(key)?.value ?? nMap?.get(key)?.count ?? 0);
        const p95 = p95Map?.get(key)?.value;
        const max = maxMap?.get(key)?.value;
        const cpuP50 = cpuMap?.get(key)?.value;
        const prev = prevP95?.get(key)?.value;
        cells.push({
            source: 'workers_observability',
            name: 'wall_time_ms',
            dims: { script, ...(path ? { path } : {}) },
            window: input.window,
            stats: {
                n,
                ...(p95 != null ? { p95 } : {}),
                ...(max != null ? { max } : {}),
                ...(cpuP50 != null ? { cpuP50 } : {}),
            },
            waitHint: waitHintOf(p95, cpuP50),
            fingerprint: `opt:${script}:${path || '-'}`,
            compare: compareHintOf(p95, prev, floor),
        });
    }
    cells.sort((a, b) => (b.stats.p95 ?? 0) - (a.stats.p95 ?? 0));
    return cells;
}

export interface ErrorBurstGroup {
    script: string;
    message: string;
    count: number;
}

/** cron 字段：数字、星号、问号、范围/列表/步长（如 star-slash-5、0-6、1,15） */
const CRON_FIELD_RE = /^(\*|\d{1,2}|\?)(\/\d{1,2})?$/;
const CRON_LIST_OR_RANGE_RE = /^(\d{1,2}|\*)([,-](\d{1,2}|\*))*(\/\d{1,2})?$/;

function looksLikeCronField(token: string): boolean {
    return CRON_FIELD_RE.test(token) || CRON_LIST_OR_RANGE_RE.test(token);
}

/**
 * Observability `$metadata.message` 噪声：cron 表达式、日志频道前缀，不当成 error burst。
 * 真异常（如 `D1_ERROR: internal error`）返回 false。
 */
export function isNoisyErrorBurstMessage(message: string): boolean {
    const text = message.trim();
    if (!text) {
        return true;
    }
    const parts = text.split(/\s+/);
    if ((parts.length === 5 || parts.length === 6) && parts.every(looksLikeCronField)) {
        return true;
    }
    if (/^\S+\s+\S+\s+ERROR$/i.test(text)) {
        return true;
    }
    if (text.length < 8 && !/error|exception|d1_/i.test(text)) {
        return true;
    }
    if (/^ai_run\s+@cf\/\S+\s+->\s+(rate_limited|error)\b/i.test(text)) {
        return true;
    }
    if (/the specified key does not exist/i.test(text)) {
        return true;
    }
    return false;
}

const AI_RUN_MESSAGE_RE = /^ai_run\s/i;

/**
 * Observability error 分组是否应跳过（Hard 噪声闸）。
 * 含 message 指纹，以及 script=`default` 上的 Workers AI `ai_run`。
 */
export function shouldSkipOpsErrorGroup(script: string, message: string): boolean {
    if (isNoisyErrorBurstMessage(message)) {
        return true;
    }
    if (script.trim() === 'default' && AI_RUN_MESSAGE_RE.test(message.trim())) {
        return true;
    }
    return false;
}

export function groupsFromCountCalculation(
    calculations: CalculationResult[] | undefined,
    input?: { scriptKey?: string; messageKey?: string },
): ErrorBurstGroup[] {
    const scriptKey = input?.scriptKey ?? DEFAULT_SCRIPT_KEY;
    const messageKey = input?.messageKey ?? DEFAULT_MESSAGE_KEY;
    const nMap = indexCalcs(calculations).get('n');
    const groups: ErrorBurstGroup[] = [];
    for (const agg of nMap?.values() ?? []) {
        const script = dim(agg.groups, scriptKey);
        const message = dim(agg.groups, messageKey);
        if (!script) {
            continue;
        }
        groups.push({
            script,
            message,
            count: Number(agg.value ?? agg.count ?? 0),
        });
    }
    groups.sort((a, b) => b.count - a.count);
    return groups;
}

/** 从 traces / invocations 响应里抽 invocation / request id（平台字段不固定） */
export function invocationIdsFromTelemetry(result: unknown, limit: number): string[] {
    const ids: string[] = [];
    const seen = new Set<string>();
    const walk = (node: unknown): void => {
        if (ids.length >= limit || node == null) {
            return;
        }
        if (Array.isArray(node)) {
            for (const item of node) {
                walk(item);
            }
            return;
        }
        if (typeof node !== 'object') {
            return;
        }
        const rec = node as Record<string, unknown>;
        for (const key of ['invocationId', 'requestId', 'traceId']) {
            const value = rec[key];
            if (typeof value === 'string' && value.trim() && !seen.has(value)) {
                seen.add(value);
                ids.push(value.trim());
                if (ids.length >= limit) {
                    return;
                }
            }
        }
        for (const value of Object.values(rec)) {
            walk(value);
        }
    };
    walk(result);
    return ids;
}
