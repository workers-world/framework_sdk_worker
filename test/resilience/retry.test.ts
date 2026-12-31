import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    configureCircuit,
    isCircuitOpen,
    recordCircuitFailure,
    resetCircuitConfig,
    resetCircuitState,
} from '../../src/resilience/circuit-breaker.js';
import type { RetryDecision } from '../../src/resilience/provider-error.js';
import {
    CircuitOpenError,
    createRetryBudget,
    withRetry,
    wrapRetryWithCircuit,
} from '../../src/resilience/retry.js';

describe('withRetry', () => {
    afterEach(() => {
        vi.useRealTimers();
        resetCircuitConfig('retry-circuit');
        resetCircuitConfig('wrap-circuit');
        resetCircuitConfig('quota-circuit');
        resetCircuitState('retry-circuit');
        resetCircuitState('wrap-circuit');
        resetCircuitState('quota-circuit');
    });

    it('returns on first success', async () => {
        const fn = vi.fn(async () => 'ok');
        await expect(withRetry(fn, { idempotent: true })).resolves.toBe('ok');
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('does not retry non-idempotent 5xx by default', async () => {
        const err = Object.assign(new Error('boom'), { status: 502 });
        const fn = vi.fn(async () => {
            throw err;
        });
        await expect(withRetry(fn, { sleep: async () => undefined })).rejects.toBe(err);
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('retries rate_limit even when not idempotent', async () => {
        let calls = 0;
        const fn = vi.fn(async () => {
            calls += 1;
            if (calls === 1) {
                throw Object.assign(new Error('limited'), { status: 429 });
            }
            return 'ok';
        });
        await expect(
            withRetry(fn, { sleep: async () => undefined, random: () => 1, jitter: false }),
        ).resolves.toBe('ok');
        expect(fn).toHaveBeenCalledTimes(2);
    });

    it('retries idempotent transient errors with delaysMs', async () => {
        let calls = 0;
        const sleeps: number[] = [];
        const fn = vi.fn(async () => {
            calls += 1;
            if (calls < 3) {
                throw Object.assign(new Error('unavailable'), { status: 503 });
            }
            return 'ok';
        });
        await expect(
            withRetry(fn, {
                idempotent: true,
                delaysMs: [10, 20],
                jitter: false,
                sleep: async (ms) => {
                    sleeps.push(ms);
                },
            }),
        ).resolves.toBe('ok');
        expect(fn).toHaveBeenCalledTimes(3);
        expect(sleeps).toEqual([10, 20]);
    });

    it('applies full jitter under the cap', async () => {
        const sleeps: number[] = [];
        const fn = vi.fn(async () => {
            throw Object.assign(new Error('unavailable'), { status: 503 });
        });
        await expect(
            withRetry(fn, {
                idempotent: true,
                maxAttempts: 2,
                delaysMs: [1000],
                capMs: 8000,
                random: () => 0.5,
                sleep: async (ms) => {
                    sleeps.push(ms);
                },
            }),
        ).rejects.toThrow(/unavailable/);
        expect(sleeps).toEqual([500]);
    });

    it('caps delay at capMs', async () => {
        const sleeps: number[] = [];
        const fn = vi.fn(async () => {
            throw Object.assign(new Error('limited'), {
                status: 429,
                headers: { 'retry-after': '3600' },
            });
        });
        await expect(
            withRetry(fn, {
                idempotent: true,
                maxAttempts: 2,
                capMs: 8000,
                jitter: false,
                sleep: async (ms) => {
                    sleeps.push(ms);
                },
            }),
        ).rejects.toThrow(/limited/);
        expect(sleeps).toEqual([8000]);
    });

    it('does not retry CircuitOpenError', async () => {
        const name = 'retry-circuit';
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);
        const fn = vi.fn(async () => 'ok');
        await expect(
            wrapRetryWithCircuit(fn, { name }, { idempotent: true }),
        ).rejects.toBeInstanceOf(CircuitOpenError);
        expect(fn).not.toHaveBeenCalled();
    });

    it('does not count quota failures toward the circuit', async () => {
        const name = 'quota-circuit';
        const quota: RetryDecision = {
            kind: 'quota',
            retryable: true,
            reason: 'neuron_4006',
            action: 'defer_until',
        };
        const fn = vi.fn(async () => {
            throw Object.assign(new Error('4006'), { status: 429 });
        });
        await expect(
            withRetry(fn, {
                circuit: { name },
                classify: () => quota,
                idempotent: true,
                maxAttempts: 3,
                sleep: async () => undefined,
            }),
        ).rejects.toThrow(/4006/);
        expect(isCircuitOpen(name)).toBe(false);
    });

    it('stops retrying when budget is exhausted', async () => {
        const budget = createRetryBudget(1);
        expect(budget.tryConsume()).toBe(true);
        const fn = vi.fn(async () => {
            throw Object.assign(new Error('unavailable'), { status: 503 });
        });
        await expect(
            withRetry(fn, {
                idempotent: true,
                maxAttempts: 3,
                budget,
                sleep: async () => undefined,
            }),
        ).rejects.toThrow(/unavailable/);
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('honors configureCircuit threshold', async () => {
        const name = 'wrap-circuit';
        configureCircuit(name, { failureThreshold: 2 });
        recordCircuitFailure(name);
        recordCircuitFailure(name);
        expect(isCircuitOpen(name)).toBe(true);
    });
});
