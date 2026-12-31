import { describe, expect, it } from 'vitest';
import {
    type AdminBatchJob,
    type AdminBatchWorkflowStep,
    adminBatchJobToJson,
    createAdminBatchJob,
    createMemoryAdminBatchJobStore,
    executeAdminBatchJob,
    isAdminBatchJobStale,
    runAdminBatchJobSteps,
} from '../src/admin-batch-job/index.js';

function nowSeq() {
    let n = 0;
    return () => {
        n += 1;
        const pad = n < 10 ? `0${n}` : String(n);
        return `2026-12-31 15:00:${pad}`;
    };
}

function inlineStep(): AdminBatchWorkflowStep {
    return {
        async do(_name, callback) {
            return callback();
        },
    };
}

describe('admin-batch-job', () => {
    it('skips already processed ids on resume', async () => {
        const store = createMemoryAdminBatchJobStore();
        const now = nowSeq();
        const job = await createAdminBatchJob(store, {
            kind: 'promote',
            ids: [11, 12, 13],
            now,
        });
        job.items.push({ id: 11, ok: true });
        await store.put(job);
        const seen: number[] = [];
        await executeAdminBatchJob(
            store,
            job.jobId,
            async (_job, id) => {
                seen.push(id);
                return { id, ok: true };
            },
            { now },
        );
        expect(seen).toEqual([12, 13]);
        const done = await store.get(job.jobId);
        expect(done?.status).toBe('completed');
        expect(done?.succeeded).toBe(3);
        expect(done?.failed).toBe(0);
        expect(done?.items.map((item) => item.id)).toEqual([11, 12, 13]);
    });

    it('continues after a single item failure', async () => {
        const store = createMemoryAdminBatchJobStore();
        const now = nowSeq();
        const job = await createAdminBatchJob(store, {
            kind: 'reject',
            ids: [21, 22],
            now,
        });
        await executeAdminBatchJob(
            store,
            job.jobId,
            async (_job, id) =>
                id === 22 ? { id, ok: false, error: 'not proposed' } : { id, ok: true },
            { now },
        );
        const done = await store.get(job.jobId);
        expect(done?.status).toBe('completed');
        expect(done?.succeeded).toBe(1);
        expect(done?.failed).toBe(1);
        expect(done?.items[1]).toEqual({ id: 22, ok: false, error: 'not proposed' });
    });

    it('marks the job failed when applyOne throws', async () => {
        const store = createMemoryAdminBatchJobStore();
        const now = nowSeq();
        const job = await createAdminBatchJob(store, {
            kind: 'promote',
            ids: [31, 32],
            now,
        });
        await runAdminBatchJobSteps(
            inlineStep(),
            store,
            job.jobId,
            async (_job, id) => {
                if (id === 32) {
                    throw new Error('sch1 timeout');
                }
                return { id, ok: true };
            },
            { now },
        );
        const done = await store.get(job.jobId);
        expect(done?.status).toBe('failed');
        expect(done?.error).toBe('sch1 timeout');
        expect(done?.items).toEqual([{ id: 31, ok: true, error: undefined }]);
    });

    it('treats a running job without progress as stale', async () => {
        const store = createMemoryAdminBatchJobStore();
        const job = await createAdminBatchJob(store, {
            kind: 'promote',
            ids: [1],
            now: () => '2026-12-31 15:00:00',
        });
        const nowMs = Date.parse('2026-12-31T15:02:00+08:00');
        expect(isAdminBatchJobStale(job, nowMs)).toBe(true);
        expect(isAdminBatchJobStale(job, Date.parse('2026-12-31T15:01:00+08:00'))).toBe(false);
        const json = adminBatchJobToJson(job as AdminBatchJob, { nowMs });
        expect(json.stale).toBe(true);
        expect(json.running).toBe(1);
        job.status = 'completed';
        expect(isAdminBatchJobStale(job, nowMs)).toBe(false);
    });
});
