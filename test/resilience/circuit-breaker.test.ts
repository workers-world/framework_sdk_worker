import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    type CircuitKv,
    configureCircuit,
    isCircuitOpen,
    isCircuitOpenDurable,
    isCircuitOpenKv,
    recordCircuitFailure,
    recordCircuitFailureDurable,
    recordCircuitFailureKv,
    recordCircuitSuccess,
    recordCircuitSuccessDurable,
    recordCircuitSuccessKv,
    resetCircuitConfig,
    shouldCountCircuitFailure,
} from '../../src/resilience/circuit-breaker.js';
import { makeFakeKv } from '../../src/test/fake-bindings.js';

describe('circuit-breaker', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('starts closed', () => {
        expect(isCircuitOpen('test-starts-closed')).toBe(false);
    });

    it('opens after three consecutive failures', () => {
        const name = 'test-open-after-three';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(false);

        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);
    });

    it('does not open before threshold', () => {
        const name = 'test-two-failures';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(false);
    });

    it('closes on success and resets failure count', () => {
        const name = 'test-success-reset';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        recordCircuitSuccess(name);

        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(false);
    });

    it('transitions to half-open after recovery timeout', () => {
        const name = 'test-recovery-timeout';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);

        vi.advanceTimersByTime(60_001);
        expect(isCircuitOpen(name)).toBe(false);
    });

    it('re-opens immediately when half-open probe fails', () => {
        const name = 'test-probe-failed';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);

        // 半开窗口：探针放行
        vi.advanceTimersByTime(60_001);
        expect(isCircuitOpen(name)).toBe(false);

        // 探针失败：立即重新熔断，且恢复窗口重置
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);
        vi.advanceTimersByTime(30_000);
        expect(isCircuitOpen(name)).toBe(true);
    });

    it('isolates state by circuit name', () => {
        recordCircuitFailure('circuit-a');
        recordCircuitFailure('circuit-a');
        recordCircuitFailure('circuit-a');

        expect(isCircuitOpen('circuit-a')).toBe(true);
        expect(isCircuitOpen('circuit-b')).toBe(false);
    });

    it('does not slide recovery window on in-window failures', () => {
        // 回归：open 期间失败曾推进 lastFailureTime，恢复窗口被持续滑动、永不转半开
        const name = 'test-no-window-slide';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);

        // 窗口内继续失败：lastFailureTime 不动
        vi.advanceTimersByTime(30_000);
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        // 再过 35s（距最初失败共 65s > 60s）：仍应转半开
        vi.advanceTimersByTime(35_000);
        expect(isCircuitOpen(name)).toBe(false);
    });

    it('honors per-name failure threshold', () => {
        const name = 'test-custom-threshold';
        configureCircuit(name, { failureThreshold: 2, recoveryTimeoutMs: 10_000 });
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(false);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);
        resetCircuitConfig(name);
    });

    it('does not count quota or permanent decisions', () => {
        expect(
            shouldCountCircuitFailure({
                kind: 'quota',
                retryable: true,
                reason: 'neuron_4006',
                action: 'defer_until',
            }),
        ).toBe(false);
        expect(
            shouldCountCircuitFailure({
                kind: 'permanent',
                retryable: false,
                reason: 'http_404',
                action: 'give_up',
            }),
        ).toBe(false);
        expect(
            shouldCountCircuitFailure({
                kind: 'transient',
                retryable: true,
                reason: 'http_5xx',
                action: 'retry',
            }),
        ).toBe(true);

        const name = 'test-skip-quota';
        recordCircuitFailure(name, {
            kind: 'quota',
            retryable: true,
            reason: 'neuron_4006',
            action: 'defer_until',
        });
        recordCircuitFailure(name, {
            kind: 'quota',
            retryable: true,
            reason: 'neuron_4006',
            action: 'defer_until',
        });
        recordCircuitFailure(name, {
            kind: 'quota',
            retryable: true,
            reason: 'neuron_4006',
            action: 'defer_until',
        });
        expect(isCircuitOpen(name)).toBe(false);
    });
});

describe('circuit-breaker kv', () => {
    it('opens after three consecutive failures and recovers', async () => {
        const kv = makeFakeKv();
        const name = 'kv-open';
        await recordCircuitFailureKv(kv, name, 1_000);
        await recordCircuitFailureKv(kv, name, 1_000);
        expect(await isCircuitOpenKv(kv, name, 1_000)).toBe(false);
        await recordCircuitFailureKv(kv, name, 1_000);
        expect(await isCircuitOpenKv(kv, name, 1_000)).toBe(true);
        expect(await isCircuitOpenKv(kv, name, 1_000 + 60_001)).toBe(false);
    });

    it('never throws on KV read/write failures (best-effort)', async () => {
        // 回归：网关曾在 AI 调用成功后因 KV 限速写失败把成功请求变 502
        const failingPut = {
            get: async () => null,
            put: async () => {
                throw new Error('KV rate limited');
            },
        } as unknown as CircuitKv;
        await expect(recordCircuitSuccessKv(failingPut, 'kv-put-fail')).resolves.toBeUndefined();
        await expect(recordCircuitFailureKv(failingPut, 'kv-put-fail')).resolves.toBeUndefined();

        const failingGet = {
            get: async () => {
                throw new Error('KV read failed');
            },
            put: async () => undefined,
        } as unknown as CircuitKv;
        await expect(isCircuitOpenKv(failingGet, 'kv-get-fail')).resolves.toBe(false);
        await expect(recordCircuitSuccessKv(failingGet, 'kv-get-fail')).resolves.toBeUndefined();
        await expect(recordCircuitFailureKv(failingGet, 'kv-get-fail')).resolves.toBeUndefined();
    });

    it('resets on success', async () => {
        const kv = makeFakeKv();
        const name = 'kv-success';
        await recordCircuitFailureKv(kv, name);
        await recordCircuitFailureKv(kv, name);
        await recordCircuitSuccessKv(kv, name);
        await recordCircuitFailureKv(kv, name);
        expect(await isCircuitOpenKv(kv, name)).toBe(false);
    });

    it('falls back to in-memory when kv missing', async () => {
        const name = 'kv-fallback-memory';
        expect(await isCircuitOpenKv(undefined, name)).toBe(false);
        await recordCircuitFailureKv(undefined, name);
        await recordCircuitFailureKv(undefined, name);
        await recordCircuitFailureKv(undefined, name);
        expect(await isCircuitOpenKv(undefined, name)).toBe(true);
    });

    it('re-opens immediately when half-open probe fails (kv)', async () => {
        const kv = makeFakeKv();
        const name = 'kv-probe-failed';
        await recordCircuitFailureKv(kv, name, 0);
        await recordCircuitFailureKv(kv, name, 0);
        await recordCircuitFailureKv(kv, name, 0);
        expect(await isCircuitOpenKv(kv, name, 0)).toBe(true);

        // 半开窗口
        expect(await isCircuitOpenKv(kv, name, 60_001)).toBe(false);

        // 探针失败：立即重开
        await recordCircuitFailureKv(kv, name, 60_001);
        expect(await isCircuitOpenKv(kv, name, 60_001)).toBe(true);
        expect(await isCircuitOpenKv(kv, name, 90_000)).toBe(true);
    });

    it('does not slide recovery window on in-window failures (kv)', async () => {
        // 与内存版同语义：open 期间失败只计数，不推进 lastFailureTime
        const kv = makeFakeKv();
        const name = 'kv-no-window-slide';
        await recordCircuitFailureKv(kv, name, 0);
        await recordCircuitFailureKv(kv, name, 0);
        await recordCircuitFailureKv(kv, name, 0);
        expect(await isCircuitOpenKv(kv, name, 0)).toBe(true);

        await recordCircuitFailureKv(kv, name, 30_000);
        await recordCircuitFailureKv(kv, name, 40_000);
        // 距最初失败 65s：窗口未被滑动，应转半开
        expect(await isCircuitOpenKv(kv, name, 65_000)).toBe(false);
    });
});

describe('circuit-breaker durable', () => {
    it('reuses the same state machine as KV', async () => {
        const store = makeFakeKv();
        const name = 'durable-open';
        await recordCircuitFailureDurable(store, name, 0);
        await recordCircuitFailureDurable(store, name, 0);
        await recordCircuitFailureDurable(store, name, 0);
        expect(await isCircuitOpenDurable(store, name, 0)).toBe(true);
        await recordCircuitSuccessDurable(store, name);
        expect(await isCircuitOpenDurable(store, name, 0)).toBe(false);
    });
});
