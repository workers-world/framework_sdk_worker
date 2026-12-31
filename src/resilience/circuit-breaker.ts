import type { RetryDecision } from './provider-error/types.js';

export const DEFAULT_FAILURE_THRESHOLD = 3;
export const DEFAULT_RECOVERY_TIMEOUT_MS = 60_000;

/** @deprecated 使用 DEFAULT_FAILURE_THRESHOLD；保留以免内部脚本硬编码断裂 */
const FAILURE_THRESHOLD = DEFAULT_FAILURE_THRESHOLD;
const RECOVERY_TIMEOUT_MS = DEFAULT_RECOVERY_TIMEOUT_MS;

export interface CircuitConfig {
    failureThreshold?: number;
    recoveryTimeoutMs?: number;
}

interface ResolvedCircuitConfig {
    failureThreshold: number;
    recoveryTimeoutMs: number;
}

interface CircuitState {
    failures: number;
    lastFailureTime: number;
    open: boolean;
}

function createState(): CircuitState {
    return { failures: 0, lastFailureTime: 0, open: false };
}

const states = new Map<string, CircuitState>();
const configs = new Map<string, ResolvedCircuitConfig>();

function resolveConfig(name: string): ResolvedCircuitConfig {
    return (
        configs.get(name) ?? {
            failureThreshold: FAILURE_THRESHOLD,
            recoveryTimeoutMs: RECOVERY_TIMEOUT_MS,
        }
    );
}

/** 按熔断名覆盖阈值 / 恢复窗口；未调用则保持 3 次 / 60s。 */
export function configureCircuit(name: string, config: CircuitConfig): void {
    const current = resolveConfig(name);
    configs.set(name, {
        failureThreshold:
            typeof config.failureThreshold === 'number' && config.failureThreshold > 0
                ? Math.floor(config.failureThreshold)
                : current.failureThreshold,
        recoveryTimeoutMs:
            typeof config.recoveryTimeoutMs === 'number' && config.recoveryTimeoutMs > 0
                ? Math.floor(config.recoveryTimeoutMs)
                : current.recoveryTimeoutMs,
    });
}

export function getCircuitConfig(name = 'default'): ResolvedCircuitConfig {
    return resolveConfig(name);
}

/** 测试用：清掉该 name 的配置覆盖（不重置运行态）。 */
export function resetCircuitConfig(name: string): void {
    configs.delete(name);
}

/** 测试用：清掉该 name 的内存运行态。 */
export function resetCircuitState(name: string): void {
    states.delete(name);
}

/**
 * 配额 / 永久 4xx / 7003 等业务失败不计入熔断。
 * 瞬态 5xx、限流、网络错误计入。
 */
export function shouldCountCircuitFailure(decision: RetryDecision): boolean {
    if (decision.kind === 'quota' || decision.kind === 'permanent') {
        return false;
    }
    if (decision.reason.includes('7003')) {
        return false;
    }
    return true;
}

function getState(name: string): CircuitState {
    let s = states.get(name);
    if (!s) {
        s = createState();
        states.set(name, s);
    }
    return s;
}

function isOpenState(state: CircuitState, name: string, now: number): boolean {
    if (!state.open) {
        return false;
    }
    if (now - state.lastFailureTime > resolveConfig(name).recoveryTimeoutMs) {
        // 半开态：放行探针请求。成功走 recordCircuitSuccess 关闭；失败走 recordCircuitFailure
        // 立即重开并重置恢复窗口。并发场景下可能放行多个探针（isolate 内无锁），可接受。
        console.log(`circuit half-open name=${name} reason=recovery_timeout`);
        return false;
    }
    return true;
}

function applySuccess(state: CircuitState, name: string, backend?: string): void {
    if (state.open || state.failures > 0) {
        const suffix = backend ? ` backend=${backend}` : '';
        console.log(
            `circuit closed name=${name} failures=${state.failures} reason=probe_success${suffix}`,
        );
    }
    state.failures = 0;
    state.open = false;
}

function applyFailure(state: CircuitState, name: string, now: number, backend?: string): void {
    const { failureThreshold, recoveryTimeoutMs } = resolveConfig(name);
    const suffix = backend ? ` backend=${backend}` : '';
    if (state.open) {
        if (now - state.lastFailureTime > recoveryTimeoutMs) {
            // 半开态探针失败：立即重新熔断，而不是重新累计阈值次数
            state.lastFailureTime = now;
            console.log(`circuit open name=${name} reason=probe_failed${suffix}`);
            return;
        }
        // 熔断窗口内的失败只计数，不推进 lastFailureTime——
        // 否则恢复窗口被持续滑动，熔断永不转半开
        state.failures++;
        return;
    }
    state.failures++;
    state.lastFailureTime = now;
    if (state.failures >= failureThreshold) {
        state.open = true;
        console.log(
            `circuit open name=${name} failures=${state.failures} reason=consecutive_failures${suffix}`,
        );
    }
}

export function isCircuitOpen(name = 'default', now = Date.now()): boolean {
    return isOpenState(getState(name), name, now);
}

export function recordCircuitSuccess(name = 'default'): void {
    applySuccess(getState(name), name);
}

export function recordCircuitFailure(
    name = 'default',
    decision?: RetryDecision,
    now = Date.now(),
): void {
    if (decision && !shouldCountCircuitFailure(decision)) {
        return;
    }
    applyFailure(getState(name), name, now);
}

/**
 * KV 子集：跨 isolate 持久化熔断（llm-gateway 等）。未传 kv 时回退进程内 Map。
 * 一致性假设：KV 读有秒级陈旧窗口、读改写非原子——失败计数在高并发下可能少计，
 * 本模块是 best-effort 熔断。内存版阈值按 isolate 独立计算（多 isolate ≈ 阈值×N）。
 */
export type CircuitKv = {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
};

/**
 * R2 / D1 等强于 KV 的持久化：cron 跨 invocation 必须用 durable，不能靠内存 Map。
 * 接口与 CircuitKv 对齐，便于同一套状态机复用。
 */
export type CircuitDurableStore = CircuitKv;

const KV_PREFIX = 'circuit:';

function kvTtlSec(name: string): number {
    return Math.ceil((resolveConfig(name).recoveryTimeoutMs * 6) / 1000);
}

function kvKey(name: string): string {
    return `${KV_PREFIX}${name}`;
}

async function readKvState(kv: CircuitKv, name: string): Promise<CircuitState> {
    const raw = await kv.get(kvKey(name));
    if (!raw) {
        return createState();
    }
    try {
        const parsed = JSON.parse(raw) as Partial<CircuitState>;
        return {
            failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
            lastFailureTime:
                typeof parsed.lastFailureTime === 'number' ? parsed.lastFailureTime : 0,
            open: parsed.open === true,
        };
    } catch {
        return createState();
    }
}

async function writeKvState(kv: CircuitKv, name: string, state: CircuitState): Promise<void> {
    await kv.put(kvKey(name), JSON.stringify(state), { expirationTtl: kvTtlSec(name) });
}

export async function isCircuitOpenKv(
    kv: CircuitKv | undefined,
    name = 'default',
    now = Date.now(),
): Promise<boolean> {
    if (!kv) {
        return isCircuitOpen(name, now);
    }
    let state: CircuitState;
    try {
        state = await readKvState(kv, name);
    } catch (e: unknown) {
        // best-effort：KV 读失败（限速/配额）视为未熔断，不阻断请求
        const msg = e instanceof Error ? e.message : String(e);
        console.warn(`circuit state read failed name=${name} error=${msg} (treated as closed)`);
        return false;
    }
    if (!state.open) {
        return false;
    }
    if (now - state.lastFailureTime > resolveConfig(name).recoveryTimeoutMs) {
        // 半开态（不回写 KV：转换由 lastFailureTime 派生，幂等）。探针成功/失败见
        // recordCircuitSuccessKv / recordCircuitFailureKv。
        // 注意：KV 读有陈旧窗口（秒级），跨 isolate 状态可能短暂滞后。
        console.log(`circuit half-open name=${name} reason=recovery_timeout backend=kv`);
        return false;
    }
    return true;
}

export async function recordCircuitSuccessKv(
    kv: CircuitKv | undefined,
    name = 'default',
): Promise<void> {
    if (!kv) {
        recordCircuitSuccess(name);
        return;
    }
    try {
        const state = await readKvState(kv, name);
        applySuccess(state, name, 'kv');
        await writeKvState(kv, name, createState());
    } catch (e: unknown) {
        // best-effort：熔断状态记账失败不向调用方传播——否则 AI 调用成功后
        // 一次 KV 限速写失败会把整个成功请求变成 5xx
        const msg = e instanceof Error ? e.message : String(e);
        console.warn(`circuit success record failed name=${name} error=${msg} (non-fatal)`);
    }
}

export async function recordCircuitFailureKv(
    kv: CircuitKv | undefined,
    name = 'default',
    now = Date.now(),
    decision?: RetryDecision,
): Promise<void> {
    if (decision && !shouldCountCircuitFailure(decision)) {
        return;
    }
    if (!kv) {
        recordCircuitFailure(name, undefined, now);
        return;
    }
    try {
        const state = await readKvState(kv, name);
        applyFailure(state, name, now, 'kv');
        await writeKvState(kv, name, state);
    } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.warn(`circuit failure record failed name=${name} error=${msg} (non-fatal)`);
    }
}

/** durable 与 KV 同一状态机；调用方注入 R2/D1 适配器。 */
export async function isCircuitOpenDurable(
    store: CircuitDurableStore | undefined,
    name = 'default',
    now = Date.now(),
): Promise<boolean> {
    return isCircuitOpenKv(store, name, now);
}

export async function recordCircuitSuccessDurable(
    store: CircuitDurableStore | undefined,
    name = 'default',
): Promise<void> {
    return recordCircuitSuccessKv(store, name);
}

export async function recordCircuitFailureDurable(
    store: CircuitDurableStore | undefined,
    name = 'default',
    now = Date.now(),
    decision?: RetryDecision,
): Promise<void> {
    return recordCircuitFailureKv(store, name, now, decision);
}
