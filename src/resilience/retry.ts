/**
 * 请求内短重试执行器。长退避（分钟级）应交 Queue / Workflow，不要在这里 sleep。
 *
 * 组合顺序：本函数在外、熔断在内——每次 attempt 都过熔断；熔断 open 的错误禁止再试。
 * 全链路只允许一层自动重试；调用方若已用 Queue 重试，把 maxAttempts 设为 1。
 */
import { sleep as defaultSleep } from '../async/sleep.js';
import {
    type CircuitKv,
    isCircuitOpen,
    isCircuitOpenKv,
    recordCircuitFailure,
    recordCircuitFailureKv,
    recordCircuitSuccess,
    recordCircuitSuccessKv,
} from './circuit-breaker.js';
import { classifiableFromUnknown } from './provider-error/normalize.js';
import { classifyProviderError } from './provider-error/registry.js';
import type { ClassifiableError, RetryDecision } from './provider-error/types.js';

export const DEFAULT_RETRY_MAX_ATTEMPTS = 3;
export const DEFAULT_RETRY_BASE_MS = 200;
export const DEFAULT_RETRY_CAP_MS = 8000;
export const DEFAULT_RETRY_WALL_BUDGET_MS = 10_000;

export class CircuitOpenError extends Error {
    readonly circuitName: string;

    constructor(circuitName: string) {
        super(`circuit open name=${circuitName}`);
        this.name = 'CircuitOpenError';
        this.circuitName = circuitName;
    }
}

export function isCircuitOpenError(error: unknown): boolean {
    return (
        error instanceof CircuitOpenError ||
        (error instanceof Error && error.name === 'CircuitOpenError')
    );
}

export interface RetryBudget {
    tryConsume(): boolean;
    onSuccess(): void;
}

/** isolate 内 token bucket：预算耗尽后不再重试（首次调用仍放行）。 */
export function createRetryBudget(capacity = 60): RetryBudget {
    let tokens = capacity;
    return {
        tryConsume(): boolean {
            if (tokens <= 0) {
                return false;
            }
            tokens -= 1;
            return true;
        },
        onSuccess(): void {
            if (tokens < capacity) {
                tokens += 1;
            }
        },
    };
}

export interface WithRetryCircuit {
    name: string;
    kv?: CircuitKv;
}

export interface WithRetryOptions {
    /** 含首次在内的最大尝试次数，默认 3 */
    maxAttempts?: number;
    /** 固定退避表（不含 jitter 前）；与指数退避二选一 */
    delaysMs?: readonly number[];
    baseMs?: number;
    capMs?: number;
    /** 默认 true：full jitter，delay = random() * capped */
    jitter?: boolean;
    /**
     * 写操作默认不重试。false 时仅 rate_limit 可再试（或显式 retryWrite）。
     * GET / 幂等读应传 true。
     */
    idempotent?: boolean;
    retryWrite?: boolean;
    isRetryable?: (error: unknown, attempt: number) => boolean;
    provider?: string;
    classify?: (error: unknown, attempt: number) => RetryDecision | null;
    delayMs?: (ctx: { error: unknown; attempt: number; decision: RetryDecision | null }) => number;
    circuit?: WithRetryCircuit;
    budget?: RetryBudget;
    sleep?: (ms: number) => Promise<void>;
    random?: () => number;
    now?: () => number;
    wallBudgetMs?: number;
    onRetry?: (info: { attempt: number; delayMs: number; error: unknown }) => void;
}

function toClassifiable(error: unknown, attempt: number): ClassifiableError {
    const base = classifiableFromUnknown(error);
    if (error && typeof error === 'object') {
        const o = error as Record<string, unknown>;
        if (!base.headers && o.headers && typeof o.headers === 'object') {
            base.headers = o.headers as Record<string, string | undefined>;
        }
        if (base.status == null && typeof o.status === 'number') {
            base.status = o.status;
        }
    }
    return { ...base, attempt };
}

function classifyError(
    error: unknown,
    attempt: number,
    options: WithRetryOptions,
): RetryDecision | null {
    if (options.classify) {
        return options.classify(error, attempt);
    }
    if (options.provider) {
        return classifyProviderError(options.provider, toClassifiable(error, attempt));
    }
    return classifyProviderError('generic', toClassifiable(error, attempt));
}

function allowRetryByIdempotency(
    decision: RetryDecision | null,
    options: WithRetryOptions,
): boolean {
    if (options.idempotent === true || options.retryWrite === true) {
        return true;
    }
    // 默认非幂等：只允许限流类重试，避免 5xx 歧义时重复创建资源
    return decision?.kind === 'rate_limit';
}

function isRetryableError(
    error: unknown,
    attempt: number,
    options: WithRetryOptions,
    decision: RetryDecision | null,
): boolean {
    if (isCircuitOpenError(error)) {
        return false;
    }
    if (!allowRetryByIdempotency(decision, options)) {
        return false;
    }
    if (options.isRetryable) {
        return options.isRetryable(error, attempt);
    }
    if (decision) {
        return decision.retryable && decision.action === 'retry';
    }
    return false;
}

function cappedDelay(raw: number, capMs: number): number {
    if (!Number.isFinite(raw) || raw < 0) {
        return 0;
    }
    return Math.min(raw, capMs);
}

function computeDelayMs(
    error: unknown,
    attempt: number,
    decision: RetryDecision | null,
    options: WithRetryOptions,
): number {
    const capMs = options.capMs ?? DEFAULT_RETRY_CAP_MS;
    const jitter = options.jitter !== false;
    const random = options.random ?? Math.random;
    let raw: number;
    if (options.delayMs) {
        raw = options.delayMs({ error, attempt, decision });
    } else if (options.delaysMs && options.delaysMs.length > 0) {
        raw = options.delaysMs[attempt] ?? options.delaysMs[options.delaysMs.length - 1] ?? 0;
    } else {
        const baseMs = options.baseMs ?? DEFAULT_RETRY_BASE_MS;
        raw = baseMs * 2 ** attempt;
    }
    if (decision?.kind === 'rate_limit' && decision.delaySeconds != null) {
        raw = Math.max(raw, decision.delaySeconds * 1000);
    }
    const capped = cappedDelay(raw, capMs);
    if (!jitter) {
        return capped;
    }
    return Math.floor(capped * random());
}

async function circuitOpen(circuit: WithRetryCircuit | undefined, now: number): Promise<boolean> {
    if (!circuit) {
        return false;
    }
    if (circuit.kv) {
        return isCircuitOpenKv(circuit.kv, circuit.name, now);
    }
    return isCircuitOpen(circuit.name, now);
}

async function circuitSuccess(circuit: WithRetryCircuit | undefined): Promise<void> {
    if (!circuit) {
        return;
    }
    if (circuit.kv) {
        await recordCircuitSuccessKv(circuit.kv, circuit.name);
        return;
    }
    recordCircuitSuccess(circuit.name);
}

async function circuitFailure(
    circuit: WithRetryCircuit | undefined,
    decision: RetryDecision | null,
    now: number,
): Promise<void> {
    if (!circuit) {
        return;
    }
    if (circuit.kv) {
        await recordCircuitFailureKv(circuit.kv, circuit.name, now, decision ?? undefined);
        return;
    }
    recordCircuitFailure(circuit.name, decision ?? undefined, now);
}

export async function withRetry<T>(
    fn: () => Promise<T>,
    options: WithRetryOptions = {},
): Promise<T> {
    const maxAttempts = options.maxAttempts ?? DEFAULT_RETRY_MAX_ATTEMPTS;
    const sleep = options.sleep ?? defaultSleep;
    const now = options.now ?? Date.now;
    const wallBudgetMs = options.wallBudgetMs ?? DEFAULT_RETRY_WALL_BUDGET_MS;
    const started = now();
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (await circuitOpen(options.circuit, now())) {
            throw new CircuitOpenError(options.circuit?.name ?? 'default');
        }
        try {
            const result = await fn();
            await circuitSuccess(options.circuit);
            options.budget?.onSuccess();
            return result;
        } catch (error) {
            lastError = error;
            const decision = classifyError(error, attempt + 1, options);
            await circuitFailure(options.circuit, decision, now());

            const retriesLeft = attempt < maxAttempts - 1;
            if (!retriesLeft || !isRetryableError(error, attempt, options, decision)) {
                throw error;
            }
            if (options.budget && !options.budget.tryConsume()) {
                throw error;
            }
            const delay = computeDelayMs(error, attempt, decision, options);
            if (now() - started + delay > wallBudgetMs) {
                throw error;
            }
            options.onRetry?.({ attempt: attempt + 1, delayMs: delay, error });
            if (delay > 0) {
                await sleep(delay);
            }
        }
    }
    throw lastError instanceof Error
        ? lastError
        : new Error(String(lastError ?? 'retry exhausted'));
}

/**
 * Retry 在外、熔断在内：每次 attempt 都检查熔断；open 时抛 CircuitOpenError 且不重试。
 */
export async function wrapRetryWithCircuit<T>(
    fn: () => Promise<T>,
    circuit: WithRetryCircuit,
    options: WithRetryOptions = {},
): Promise<T> {
    return withRetry(fn, { ...options, circuit });
}
