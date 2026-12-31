/**
 * Admin 后台批量任务契约：R2/D1 存储注入、续跑、Workflow 逐步执行、过期判定。
 * Workflow 类必须由各 Worker 自己 export；本模块只提供任务形状与落盘循环。
 */
import { shanghaiWallClock } from '../time/shanghai.js';
import { type WorkflowStepResult, workflowStepOk } from '../workflow/step-result.js';

export const ADMIN_BATCH_JOB_STALE_MS = 2 * 60 * 1000;

const JOB_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WALL_CLOCK_RE = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/;

export type AdminBatchJobStatus = 'running' | 'completed' | 'failed';

export interface AdminBatchJobItem {
    id: number;
    ok: boolean;
    error?: string;
}

export interface AdminBatchJob<TPayload = Record<string, unknown>> {
    jobId: string;
    kind: string;
    status: AdminBatchJobStatus;
    requested: number;
    succeeded: number;
    failed: number;
    ids: number[];
    items: AdminBatchJobItem[];
    payload: TPayload;
    createdAt: string;
    updatedAt: string;
    finishedAt: string | null;
    error: string | null;
}

export interface AdminBatchJobStore<TPayload = Record<string, unknown>> {
    get(jobId: string): Promise<AdminBatchJob<TPayload> | null>;
    put(job: AdminBatchJob<TPayload>): Promise<void>;
}

export type AdminBatchApplyOne<TPayload = Record<string, unknown>> = (
    job: AdminBatchJob<TPayload>,
    id: number,
) => Promise<AdminBatchJobItem>;

/** Workflow `step.do` 的最小面；Worker 传入真实 WorkflowStep 即可。 */
export interface AdminBatchWorkflowStep {
    do<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

export interface CreateAdminBatchJobInput<TPayload = Record<string, unknown>> {
    kind: string;
    ids: number[];
    payload?: TPayload;
    jobId?: string;
    now?: () => string;
}

export interface AdminBatchJobJson<TPayload = Record<string, unknown>> {
    ok: true;
    jobId: string;
    kind: string;
    status: AdminBatchJobStatus;
    requested: number;
    succeeded: number;
    failed: number;
    running: number;
    ids: number[];
    items: AdminBatchJobItem[];
    payload: TPayload;
    error: string | null;
    createdAt: string;
    updatedAt: string;
    finishedAt: string | null;
    stale: boolean;
}

export function isAdminBatchJobId(raw: string): boolean {
    return JOB_ID_RE.test(raw);
}

export function defaultAdminBatchJobNow(): string {
    return shanghaiWallClock();
}

export function parseAdminBatchJobTimeMs(raw: string | null | undefined): number | null {
    const s = raw?.trim();
    if (!s) {
        return null;
    }
    const wall = WALL_CLOCK_RE.exec(s);
    if (wall) {
        const ms = Date.parse(`${wall[1]}T${wall[2]}+08:00`);
        return Number.isFinite(ms) ? ms : null;
    }
    const ms = Date.parse(s);
    return Number.isFinite(ms) ? ms : null;
}

export function createMemoryAdminBatchJobStore<
    TPayload = Record<string, unknown>,
>(): AdminBatchJobStore<TPayload> & {
    jobs: Map<string, AdminBatchJob<TPayload>>;
} {
    const jobs = new Map<string, AdminBatchJob<TPayload>>();
    return {
        jobs,
        async get(jobId: string) {
            const job = jobs.get(jobId);
            return job ? cloneJob(job) : null;
        },
        async put(job: AdminBatchJob<TPayload>) {
            jobs.set(job.jobId, cloneJob(job));
        },
    };
}

export function createR2AdminBatchJobStore<TPayload = Record<string, unknown>>(
    bucket: R2Bucket,
    prefix: string,
): AdminBatchJobStore<TPayload> {
    const normalized = prefix.endsWith('/') ? prefix : `${prefix}/`;
    return {
        async get(jobId: string) {
            if (!isAdminBatchJobId(jobId)) {
                return null;
            }
            const obj = await bucket.get(`${normalized}${jobId}.json`);
            if (!obj) {
                return null;
            }
            try {
                return parseAdminBatchJob<TPayload>(JSON.parse(await obj.text()));
            } catch {
                return null;
            }
        },
        async put(job: AdminBatchJob<TPayload>) {
            await bucket.put(`${normalized}${job.jobId}.json`, JSON.stringify(job), {
                httpMetadata: { contentType: 'application/json' },
            });
        },
    };
}

export async function createAdminBatchJob<TPayload = Record<string, unknown>>(
    store: AdminBatchJobStore<TPayload>,
    input: CreateAdminBatchJobInput<TPayload>,
): Promise<AdminBatchJob<TPayload>> {
    const now = (input.now ?? defaultAdminBatchJobNow)();
    const ids = [...input.ids];
    const job: AdminBatchJob<TPayload> = {
        jobId: input.jobId ?? crypto.randomUUID(),
        kind: input.kind,
        status: 'running',
        requested: ids.length,
        succeeded: 0,
        failed: 0,
        ids,
        items: [],
        payload: (input.payload ?? {}) as TPayload,
        createdAt: now,
        updatedAt: now,
        finishedAt: null,
        error: null,
    };
    await store.put(job);
    return job;
}

export async function getAdminBatchJob<TPayload = Record<string, unknown>>(
    store: AdminBatchJobStore<TPayload>,
    jobId: string,
): Promise<AdminBatchJob<TPayload> | null> {
    if (!isAdminBatchJobId(jobId)) {
        return null;
    }
    return store.get(jobId);
}

export async function persistAdminBatchJob<TPayload = Record<string, unknown>>(
    store: AdminBatchJobStore<TPayload>,
    job: AdminBatchJob<TPayload>,
    now: () => string = defaultAdminBatchJobNow,
): Promise<void> {
    job.updatedAt = now();
    recountJob(job);
    await store.put(job);
}

export async function failAdminBatchJob<TPayload = Record<string, unknown>>(
    store: AdminBatchJobStore<TPayload>,
    jobId: string,
    error: string,
    now: () => string = defaultAdminBatchJobNow,
): Promise<AdminBatchJob<TPayload> | null> {
    const job = await store.get(jobId);
    if (!job) {
        return null;
    }
    if (job.status !== 'running') {
        return job;
    }
    job.status = 'failed';
    job.finishedAt = now();
    job.error = error;
    await persistAdminBatchJob(store, job, now);
    return job;
}

export function isAdminBatchJobStale<TPayload = Record<string, unknown>>(
    job: Pick<AdminBatchJob<TPayload>, 'status' | 'updatedAt'>,
    nowMs = Date.now(),
    staleMs = ADMIN_BATCH_JOB_STALE_MS,
): boolean {
    if (job.status !== 'running') {
        return false;
    }
    const updatedMs = parseAdminBatchJobTimeMs(job.updatedAt);
    if (updatedMs == null) {
        return false;
    }
    return nowMs - updatedMs >= staleMs;
}

export function adminBatchJobToJson<TPayload = Record<string, unknown>>(
    job: AdminBatchJob<TPayload>,
    options?: { nowMs?: number; staleMs?: number },
): AdminBatchJobJson<TPayload> {
    recountJob(job);
    const done = job.succeeded + job.failed;
    return {
        ok: true,
        jobId: job.jobId,
        kind: job.kind,
        status: job.status,
        requested: job.requested,
        succeeded: job.succeeded,
        failed: job.failed,
        running: job.status === 'running' ? Math.max(0, job.requested - done) : 0,
        ids: job.ids,
        items: job.items,
        payload: job.payload,
        error: job.error,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
        finishedAt: job.finishedAt,
        stale: isAdminBatchJobStale(job, options?.nowMs, options?.staleMs),
    };
}

export function adminBatchJobStepName(index: number, id: number): string {
    return `${String(index + 1).padStart(2, '0')}-处理-${id}`;
}

/**
 * 按条 step.do；已处理 id 跳过。单条失败继续；抛错则任务标 failed。
 * step 成功但落盘失败时，用 step 返回值补写 items，避免 replay 丢进度。
 */
export async function runAdminBatchJobSteps<TPayload = Record<string, unknown>>(
    step: AdminBatchWorkflowStep,
    store: AdminBatchJobStore<TPayload>,
    jobId: string,
    applyOne: AdminBatchApplyOne<TPayload>,
    options?: { now?: () => string },
): Promise<AdminBatchJob<TPayload> | null> {
    const now = options?.now ?? defaultAdminBatchJobNow;
    let job = await store.get(jobId);
    if (!job) {
        return null;
    }
    if (job.status !== 'running') {
        return job;
    }
    try {
        for (let i = 0; i < job.ids.length; i++) {
            const id = job.ids[i] as number;
            job = (await store.get(jobId)) ?? job;
            if (job.status !== 'running') {
                return job;
            }
            if (job.items.some((item) => item.id === id)) {
                continue;
            }
            const stepResult = await step.do(adminBatchJobStepName(i, id), async () => {
                const current = await store.get(jobId);
                if (!current) {
                    return workflowStepOk('任务已结束', {
                        id,
                        ok: false,
                        error: 'job not running',
                    });
                }
                if (current.status !== 'running') {
                    return workflowStepOk('任务已结束', {
                        id,
                        ok: false,
                        error: 'job not running',
                    });
                }
                const existing = current.items.find((item) => item.id === id);
                if (existing) {
                    return workflowStepOk('已处理，跳过', existing);
                }
                const item = await applyOne(current, id);
                current.items.push(item);
                await persistAdminBatchJob(store, current, now);
                return workflowStepOk(item.ok ? `已处理 ${id}` : `处理失败 ${id}`, item);
            });
            await reconcileStepItem(store, jobId, unwrapStepItem(stepResult, id), now);
        }
        job = (await store.get(jobId)) ?? job;
        if (job.status !== 'running') {
            return job;
        }
        job.status = 'completed';
        job.finishedAt = now();
        job.error = null;
        await persistAdminBatchJob(store, job, now);
        return job;
    } catch (e) {
        const message = e instanceof Error ? e.message : 'batch job failed';
        return failAdminBatchJob(store, jobId, message, now);
    }
}

/** 无 Workflow 时的顺序执行，供单测与非 durable 宿主。 */
export async function executeAdminBatchJob<TPayload = Record<string, unknown>>(
    store: AdminBatchJobStore<TPayload>,
    jobId: string,
    applyOne: AdminBatchApplyOne<TPayload>,
    options?: { now?: () => string },
): Promise<AdminBatchJob<TPayload> | null> {
    const inlineStep: AdminBatchWorkflowStep = {
        async do(_name, callback) {
            return callback();
        },
    };
    return runAdminBatchJobSteps(inlineStep, store, jobId, applyOne, options);
}

function cloneJob<TPayload>(job: AdminBatchJob<TPayload>): AdminBatchJob<TPayload> {
    return {
        ...job,
        ids: [...job.ids],
        items: job.items.map((item) => ({ ...item })),
        payload: job.payload,
    };
}

function recountJob<TPayload>(job: AdminBatchJob<TPayload>): void {
    job.succeeded = job.items.filter((item) => item.ok).length;
    job.failed = job.items.filter((item) => !item.ok).length;
}

function parseAdminBatchJob<TPayload>(raw: unknown): AdminBatchJob<TPayload> | null {
    if (!raw || typeof raw !== 'object') {
        return null;
    }
    const rec = raw as Record<string, unknown>;
    if (typeof rec.jobId !== 'string' || typeof rec.kind !== 'string') {
        return null;
    }
    const ids = Array.isArray(rec.ids)
        ? rec.ids.map((id) => Number(id)).filter((id) => Number.isSafeInteger(id) && id > 0)
        : [];
    const items = Array.isArray(rec.items)
        ? rec.items
              .map((item) => parseItem(item))
              .filter((item): item is AdminBatchJobItem => item != null)
        : [];
    const status = rec.status === 'completed' || rec.status === 'failed' ? rec.status : 'running';
    return {
        jobId: rec.jobId,
        kind: rec.kind,
        status,
        requested: typeof rec.requested === 'number' ? rec.requested : ids.length,
        succeeded: typeof rec.succeeded === 'number' ? rec.succeeded : 0,
        failed: typeof rec.failed === 'number' ? rec.failed : 0,
        ids,
        items,
        payload: (rec.payload ?? {}) as TPayload,
        createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : '',
        updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : '',
        finishedAt: typeof rec.finishedAt === 'string' ? rec.finishedAt : null,
        error: typeof rec.error === 'string' ? rec.error : null,
    };
}

function parseItem(raw: unknown): AdminBatchJobItem | null {
    if (!raw || typeof raw !== 'object') {
        return null;
    }
    const rec = raw as Record<string, unknown>;
    const id = Number(rec.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return null;
    }
    return {
        id,
        ok: rec.ok === true,
        error: typeof rec.error === 'string' ? rec.error : undefined,
    };
}

function unwrapStepItem(result: unknown, id: number): AdminBatchJobItem {
    if (result && typeof result === 'object' && 'payload' in result) {
        const payload = (result as WorkflowStepResult<AdminBatchJobItem>).payload;
        const parsed = parseItem(payload);
        if (parsed) {
            return parsed;
        }
    }
    const parsed = parseItem(result);
    if (parsed) {
        return parsed;
    }
    return { id, ok: false, error: 'invalid step result' };
}

async function reconcileStepItem<TPayload>(
    store: AdminBatchJobStore<TPayload>,
    jobId: string,
    item: AdminBatchJobItem,
    now: () => string,
): Promise<void> {
    const job = await store.get(jobId);
    if (!job) {
        return;
    }
    if (job.status !== 'running') {
        return;
    }
    if (job.items.some((existing) => existing.id === item.id)) {
        return;
    }
    job.items.push(item);
    await persistAdminBatchJob(store, job, now);
}
