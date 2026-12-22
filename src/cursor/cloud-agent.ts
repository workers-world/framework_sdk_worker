/**
 * Cursor Cloud Agents API 客户端（通用版）：创建 agent → 轮询 run → 拿 PR URL。
 * 上游：orchestrator（quality-fix）、sch1（issue 任务执行）。
 * 下游：api.cursor.com/v1。
 * 不变量：apiKey 为 SecretLike（resolveSecret 解析）；轮询至终态或超时；错误规范成可读字符串。
 */
import { sleep } from '../async/sleep.js';
import { resolveSecret, type SecretLike } from '../secrets/resolve.js';
import { readSseStream } from './sse-parser.js';

const CURSOR_API_BASE = 'https://api.cursor.com/v1';

/** Cursor `/v1/models` 原始条目（无 provider） */
interface CursorApiModel {
    id: string;
    name?: string;
}

/** listCursorModels 返回值；与 `AgentModelsListResult` 结构兼容（provider 固定 cursor） */
export interface CursorAgentModelsListResult {
    ok: boolean;
    provider: 'cursor';
    models?: Array<{ id: string; name?: string; provider: 'cursor' }>;
    error?: string;
    status?: number;
}

/** @deprecated Prefer {@link AgentModelEntry} from `framework_sdk_worker/agent` (includes `provider`). */
export type CursorModelEntry = CursorApiModel;

/** @deprecated Prefer {@link AgentModelsListResult} from `framework_sdk_worker/agent`. */
export type CursorModelsListResult = {
    ok: boolean;
    models?: CursorApiModel[];
    error?: string;
    status?: number;
};

export interface CursorAgentCreateInput {
    apiKey: SecretLike;
    /** 仓库 https URL */
    repoUrl: string;
    promptText: string;
    /** model id（如 composer-2.5 / auto）；缺省 auto */
    modelId?: string;
    autoCreatePR?: boolean;
    name?: string;
    /**
     * 可选 checkout 起点（分支名或 SHA）。
     * 省略时 Cursor 使用仓库默认分支；在已有 dev PR 头上修须传 headRef。
     */
    startingRef?: string;
}

export interface CursorAgentRunRef {
    agentId: string;
    runId: string;
}

export interface CursorAgentRunResult {
    status: string;
    resultText?: string;
    prUrl?: string;
    error?: string;
}

interface CursorCreateResponse {
    ok?: boolean;
    agent?: { id?: string };
    run?: { id?: string; status?: string };
    error?: string | { code?: string; message?: string };
    message?: string;
}

interface CursorRunResponse {
    status?: string;
    result?: string;
    error?: string | { code?: string; message?: string };
    git?: {
        branches?: Array<{ prUrl?: string; url?: string }>;
    };
}

/** 将 Cursor API 的 error 字段规范成可读字符串 */
export function formatCursorApiError(
    error: unknown,
    fallback?: string,
    httpStatus?: number,
): string {
    if (typeof error === 'string' && error.trim()) {
        return error.trim();
    }
    if (error && typeof error === 'object') {
        const obj = error as { code?: unknown; message?: unknown };
        const message = typeof obj.message === 'string' ? obj.message.trim() : '';
        const code = typeof obj.code === 'string' ? obj.code.trim() : '';
        if (message && code) {
            return `${code}: ${message}`;
        }
        if (message) {
            return message;
        }
        if (code) {
            return code;
        }
        try {
            const json = JSON.stringify(error);
            if (json && json !== '{}') {
                return json.slice(0, 500);
            }
        } catch {
            /* ignore */
        }
    }
    if (fallback?.trim()) {
        return fallback.trim();
    }
    if (httpStatus != null) {
        return `HTTP ${httpStatus}`;
    }
    return 'Cursor API error';
}

async function cursorFetch<T>(
    apiKey: string,
    path: string,
    init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T; text: string }> {
    let resp: Response;
    try {
        resp = await fetch(`${CURSOR_API_BASE}${path}`, {
            ...init,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Basic ${btoa(`${apiKey}:`)}`,
                ...(init?.headers ?? {}),
            },
        });
    } catch (e: unknown) {
        // 网络瞬断归一为 status 0 失败结果，调用方按 retryable 处理，不再收到裸 Error
        const msg = e instanceof Error ? e.message : String(e);
        return { ok: false, status: 0, data: {} as T, text: `network error: ${msg}` };
    }
    const text = await resp.text();
    let data = {} as T;
    if (text) {
        try {
            data = JSON.parse(text) as T;
        } catch {
            data = {} as T;
        }
    }
    return { ok: resp.ok, status: resp.status, data, text };
}

function normalizeCursorModelEntry(raw: unknown): CursorApiModel | null {
    if (typeof raw === 'string' && raw.trim()) {
        return { id: raw.trim() };
    }
    if (!raw || typeof raw !== 'object') {
        return null;
    }
    const obj = raw as { id?: unknown; name?: unknown; model?: unknown };
    const id =
        (typeof obj.id === 'string' && obj.id.trim()) ||
        (typeof obj.model === 'string' && obj.model.trim()) ||
        '';
    if (!id) {
        return null;
    }
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : undefined;
    return { id, name };
}

function parseCursorModelsPayload(data: unknown): CursorApiModel[] {
    if (!data || typeof data !== 'object') {
        return [];
    }
    const root = data as {
        models?: unknown;
        data?: unknown;
        items?: unknown;
    };
    const candidates = [root.models, root.data, root.items];
    for (const list of candidates) {
        if (!Array.isArray(list)) {
            continue;
        }
        const out: CursorApiModel[] = [];
        for (const item of list) {
            const entry = normalizeCursorModelEntry(item);
            if (entry) {
                out.push(entry);
            }
        }
        if (out.length > 0) {
            return out;
        }
    }
    return [];
}

function toCursorAgentModels(
    models: CursorApiModel[],
): NonNullable<CursorAgentModelsListResult['models']> {
    return models.map((m) => ({
        id: m.id,
        name: m.name,
        provider: 'cursor' as const,
    }));
}

/** 列出 Cloud Agent 可用模型（GET /v1/models）；返回带 `provider: 'cursor'` 的统一形态 */
export async function listCursorModels(apiKey: SecretLike): Promise<CursorAgentModelsListResult> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { ok: false, provider: 'cursor', error: 'CURSOR_API_KEY not configured' };
    }
    const resp = await cursorFetch<{ models?: unknown; data?: unknown; error?: unknown }>(
        resolved,
        '/models',
    );
    if (!resp.ok) {
        return {
            ok: false,
            provider: 'cursor',
            error: formatCursorApiError(resp.data.error, resp.text.slice(0, 300), resp.status),
            status: resp.status,
        };
    }
    const models = parseCursorModelsPayload(resp.data);
    if (models.length === 0) {
        return {
            ok: true,
            provider: 'cursor',
            models: toCursorAgentModels([{ id: 'auto', name: 'auto' }]),
        };
    }
    return { ok: true, provider: 'cursor', models: toCursorAgentModels(models) };
}

/** 创建 Cloud Agent run（autoCreatePR 默认 true，供提 PR 类任务） */
export async function createCursorAgent(
    input: CursorAgentCreateInput,
): Promise<{ ok: boolean; ref?: CursorAgentRunRef; error?: string; status?: number }> {
    const apiKey = await resolveSecret(input.apiKey);
    if (!apiKey) {
        return { ok: false, error: 'CURSOR_API_KEY not configured' };
    }

    const startingRef = input.startingRef?.trim();
    const body = {
        prompt: { text: input.promptText },
        mode: 'agent',
        model: { id: input.modelId?.trim() || 'auto' },
        repos: [startingRef ? { url: input.repoUrl, startingRef } : { url: input.repoUrl }],
        autoCreatePR: input.autoCreatePR !== false,
        skipReviewerRequest: true,
        name: input.name ?? `agent-${Date.now()}`,
    };

    const resp = await cursorFetch<CursorCreateResponse>(apiKey, '/agents', {
        method: 'POST',
        body: JSON.stringify(body),
    });

    const bodyFailed = resp.data.ok === false || Boolean(resp.data.error);
    if (!resp.ok || bodyFailed) {
        const err = formatCursorApiError(
            resp.data.error ?? resp.data.message,
            resp.text.slice(0, 500),
            resp.status,
        );
        return { ok: false, error: err, status: resp.status };
    }

    const agentId = resp.data.agent?.id;
    const runId = resp.data.run?.id;
    if (!agentId || !runId) {
        return { ok: false, error: 'Cursor create response missing agent/run id' };
    }
    return { ok: true, ref: { agentId, runId } };
}

export const CURSOR_RUN_TERMINAL_STATUSES = new Set([
    'FINISHED',
    'ERROR',
    'CANCELLED',
    'EXPIRED',
    'FAILED',
]);

const TERMINAL = CURSOR_RUN_TERMINAL_STATUSES;

export type CursorStreamEvent =
    | { type: 'status'; runId?: string; status: string }
    | { type: 'assistant'; text: string }
    | { type: 'thinking'; text: string }
    | {
          type: 'tool_call';
          callId: string;
          name: string;
          status: 'running' | 'completed';
          args?: unknown;
          result?: unknown;
          truncated?: unknown;
      }
    | {
          type: 'result';
          status: string;
          runId?: string;
          text?: string;
          durationMs?: number;
          prUrl?: string;
      }
    | { type: 'error'; code: string; message: string }
    | { type: 'done' };

/** SSE 流已过期（HTTP 410 stream_expired）；调用方应 fallback GET run */
export class CursorStreamExpiredError extends Error {
    constructor(message = 'stream_expired') {
        super(message);
        this.name = 'CursorStreamExpiredError';
    }
}

/**
 * SSE 流尚未就绪或暂不可用（HTTP 409 stream_unavailable，常见于 Cloud Agent VM 冷启动）。
 * 调用方应退避重连；可先 GET run 若已终态则无需再连。
 */
export class CursorStreamUnavailableError extends Error {
    constructor(message = 'stream_unavailable') {
        super(message);
        this.name = 'CursorStreamUnavailableError';
    }
}

/** 识别 Cursor SSE / HTTP 错误是否为「流未就绪」瞬态（409 或 body code stream_unavailable） */
export function isCursorStreamUnavailable(code: string, message?: string): boolean {
    const c = code.trim().toLowerCase();
    if (c === 'http_409' || c === 'stream_unavailable') {
        return true;
    }
    const m = (message ?? '').toLowerCase();
    return m.includes('stream_unavailable') || m.includes('stream is no longer available');
}

function parseJsonData(data: string): Record<string, unknown> {
    if (!data.trim()) {
        return {};
    }
    try {
        const parsed = JSON.parse(data) as unknown;
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

function prUrlFromGit(git: unknown): string | undefined {
    if (!git || typeof git !== 'object') {
        return undefined;
    }
    const branches = (git as { branches?: Array<{ prUrl?: string }> }).branches;
    return branches?.find((b) => b.prUrl)?.prUrl;
}

/** 将 SSE 帧映射为 CursorStreamEvent；heartbeat / interaction_update 返回 null */
export function mapCursorSseFrame(frame: {
    id?: string;
    event: string;
    data: string;
}): (CursorStreamEvent & { id?: string }) | null {
    const payload = parseJsonData(frame.data);
    const base = frame.id ? { id: frame.id } : {};
    switch (frame.event) {
        case 'status':
            return {
                ...base,
                type: 'status',
                runId: typeof payload.runId === 'string' ? payload.runId : undefined,
                status: typeof payload.status === 'string' ? payload.status : 'UNKNOWN',
            };
        case 'assistant':
            return {
                ...base,
                type: 'assistant',
                text: typeof payload.text === 'string' ? payload.text : '',
            };
        case 'thinking':
            return {
                ...base,
                type: 'thinking',
                text: typeof payload.text === 'string' ? payload.text : '',
            };
        case 'tool_call':
            return {
                ...base,
                type: 'tool_call',
                callId: String(payload.callId ?? ''),
                name: String(payload.name ?? ''),
                status: payload.status === 'completed' ? 'completed' : 'running',
                args: payload.args,
                result: payload.result,
                truncated: payload.truncated,
            };
        case 'result': {
            const git = payload.git;
            return {
                ...base,
                type: 'result',
                runId: typeof payload.runId === 'string' ? payload.runId : undefined,
                status: typeof payload.status === 'string' ? payload.status : 'UNKNOWN',
                text: typeof payload.text === 'string' ? payload.text : undefined,
                durationMs: typeof payload.durationMs === 'number' ? payload.durationMs : undefined,
                prUrl: prUrlFromGit(git),
            };
        }
        case 'error':
            return {
                ...base,
                type: 'error',
                code: typeof payload.code === 'string' ? payload.code : 'stream_error',
                message: typeof payload.message === 'string' ? payload.message : frame.data,
            };
        case 'done':
            return { ...base, type: 'done' };
        case 'heartbeat':
        case 'interaction_update':
            return null;
        default:
            return null;
    }
}

/** streamCursorAgentRun 默认整体超时：SSE 长流兜底，防止上游挂起占满 Worker 墙钟 */
export const CURSOR_STREAM_DEFAULT_TIMEOUT_MS = 300_000;

export interface CursorStreamOptions {
    lastEventId?: string;
    /** 调用方取消/超时 signal；传入后整体超时由调用方负责 */
    signal?: AbortSignal;
    /** 整体超时 ms；缺省 {@link CURSOR_STREAM_DEFAULT_TIMEOUT_MS}，传 signal 时忽略 */
    timeoutMs?: number;
}

/**
 * 消费 Cursor run SSE 直至 `done` 或连接结束；410 抛 CursorStreamExpiredError；409 抛 CursorStreamUnavailableError。
 * 默认带 5 分钟整体超时（AbortSignal.timeout），避免上游挂起；可用 opts.signal / opts.timeoutMs 覆盖。
 */
export async function* streamCursorAgentRun(
    apiKey: SecretLike,
    ref: CursorAgentRunRef,
    opts?: CursorStreamOptions,
): AsyncGenerator<CursorStreamEvent & { id?: string }> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        yield { type: 'error', code: 'config', message: 'CURSOR_API_KEY not configured' };
        return;
    }

    const headers: Record<string, string> = {
        Accept: 'text/event-stream',
        Authorization: `Basic ${btoa(`${resolved}:`)}`,
    };
    if (opts?.lastEventId) {
        headers['Last-Event-ID'] = opts.lastEventId;
    }

    // 默认整体超时兜底；显式 signal 优先（超时责任移交调用方），timeoutMs 次之
    const signal =
        opts?.signal ?? AbortSignal.timeout(opts?.timeoutMs ?? CURSOR_STREAM_DEFAULT_TIMEOUT_MS);

    const resp = await fetch(
        `${CURSOR_API_BASE}/agents/${encodeURIComponent(ref.agentId)}/runs/${encodeURIComponent(ref.runId)}/stream`,
        { headers, signal },
    );

    if (resp.status === 410) {
        throw new CursorStreamExpiredError();
    }
    if (resp.status === 409) {
        const text = await resp.text();
        let errBody: unknown;
        try {
            errBody = JSON.parse(text) as unknown;
        } catch {
            errBody = text;
        }
        throw new CursorStreamUnavailableError(
            formatCursorApiError(errBody, text.slice(0, 300), resp.status),
        );
    }
    if (!resp.ok) {
        const text = await resp.text();
        let errBody: unknown;
        try {
            errBody = JSON.parse(text) as unknown;
        } catch {
            errBody = text;
        }
        yield {
            type: 'error',
            code: `http_${resp.status}`,
            message: formatCursorApiError(errBody, text.slice(0, 300), resp.status),
        };
        return;
    }
    if (!resp.body) {
        yield { type: 'error', code: 'no_body', message: 'SSE response missing body' };
        return;
    }

    for await (const frame of readSseStream(resp.body)) {
        const mapped = mapCursorSseFrame(frame);
        if (mapped) {
            yield mapped;
            if (mapped.type === 'done') {
                return;
            }
        }
    }
}

/** 单次查询 run 状态（不循环）：供调用方实现 step 化轮询（轮询间可检查取消/暂停标志） */
export async function fetchCursorAgentRun(
    apiKey: SecretLike,
    ref: CursorAgentRunRef,
): Promise<CursorAgentRunResult & { terminal: boolean; retryable?: boolean }> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { status: 'ERROR', terminal: true, error: 'CURSOR_API_KEY not configured' };
    }
    const resp = await cursorFetch<CursorRunResponse>(
        resolved,
        `/agents/${encodeURIComponent(ref.agentId)}/runs/${encodeURIComponent(ref.runId)}`,
    );
    if (!resp.ok) {
        const error = formatCursorApiError(resp.data.error, resp.text.slice(0, 300), resp.status);
        if (resp.status === 0 || isCursorRetryableStatus(resp.status)) {
            // 429/5xx/网络瞬断（status 0）：非终态、可重试，调用方应退避重查而非终止任务
            return { status: 'UNKNOWN', terminal: false, retryable: true, error };
        }
        // 404/400/401/403 等确认性错误：终态失败，轮询方据此终止
        return { status: 'ERROR', terminal: true, error };
    }
    const status = resp.data.status ?? 'UNKNOWN';
    const prUrl = resp.data.git?.branches?.find((b) => b.prUrl)?.prUrl;
    return {
        status,
        terminal: TERMINAL.has(status),
        resultText: resp.data.result,
        prUrl,
        error: status === 'FINISHED' ? undefined : formatCursorApiError(resp.data.error, status),
    };
}

/** Poll run 直至终态或超时（非 step 环境/简单场景用；Workflows 里建议 fetchCursorAgentRun + step.sleep 循环） */
export async function pollCursorAgentRun(
    apiKey: SecretLike,
    ref: CursorAgentRunRef,
    options?: { maxAttempts?: number; intervalMs?: number },
): Promise<CursorAgentRunResult> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { status: 'ERROR', error: 'CURSOR_API_KEY not configured' };
    }

    const maxAttempts = options?.maxAttempts ?? 40;
    const intervalMs = options?.intervalMs ?? 15_000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const result = await fetchCursorAgentRun(apiKey, ref);
        if (result.terminal) {
            return {
                status: result.status,
                resultText: result.resultText,
                prUrl: result.prUrl,
                error: result.error,
            };
        }

        if (attempt + 1 < maxAttempts) {
            await sleep(intervalMs);
        }
    }

    return { status: 'TIMEOUT', error: 'poll timeout' };
}

export interface CursorTokenUsage {
    inputTokens: number;
    outputTokens: number;
    cacheWriteTokens: number;
    cacheReadTokens: number;
    totalTokens: number;
}

export interface CursorAgentUsageResult {
    ok: boolean;
    totalTokens?: number;
    usage?: CursorTokenUsage;
    error?: string;
}

interface CursorUsageResponse {
    totalUsage?: {
        inputTokens?: number;
        outputTokens?: number;
        cacheWriteTokens?: number;
        cacheReadTokens?: number;
        totalTokens?: number;
    };
    runs?: Array<{
        id?: string;
        runId?: string;
        usage?: {
            inputTokens?: number;
            outputTokens?: number;
            cacheWriteTokens?: number;
            cacheReadTokens?: number;
            totalTokens?: number;
        };
    }>;
    error?: string | { code?: string; message?: string };
}

function normalizeUsage(
    raw:
        | {
              inputTokens?: number;
              outputTokens?: number;
              cacheWriteTokens?: number;
              cacheReadTokens?: number;
              totalTokens?: number;
          }
        | null
        | undefined,
): CursorTokenUsage | null {
    if (!raw) {
        return null;
    }
    const inputTokens = Number(raw.inputTokens ?? 0);
    const outputTokens = Number(raw.outputTokens ?? 0);
    const cacheWriteTokens = Number(raw.cacheWriteTokens ?? 0);
    const cacheReadTokens = Number(raw.cacheReadTokens ?? 0);
    const totalTokens =
        Number(raw.totalTokens ?? 0) ||
        inputTokens + outputTokens + cacheWriteTokens + cacheReadTokens;
    if (!Number.isFinite(totalTokens) || totalTokens <= 0) {
        return null;
    }
    return { inputTokens, outputTokens, cacheWriteTokens, cacheReadTokens, totalTokens };
}

function runUsageId(run: { id?: string; runId?: string }): string | undefined {
    const id = run.id ?? run.runId;
    return id != null && id !== '' ? id : undefined;
}

/** 查询 Cloud Agent token 用量（可按 runId 过滤） */
export async function fetchCursorAgentUsage(
    apiKey: SecretLike,
    agentId: string,
    opts?: { runId?: string },
): Promise<CursorAgentUsageResult> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { ok: false, error: 'CURSOR_API_KEY not configured' };
    }
    const qs = opts?.runId ? `?runId=${encodeURIComponent(opts.runId)}` : '';
    const resp = await cursorFetch<CursorUsageResponse>(
        resolved,
        `/agents/${encodeURIComponent(agentId)}/usage${qs}`,
    );
    if (!resp.ok) {
        return {
            ok: false,
            error: formatCursorApiError(resp.data.error, resp.text.slice(0, 300), resp.status),
        };
    }
    // 传 runId：优先匹配 runs[].id|runId 的 usage；匹配到但全 0 / 无 usage（官方：尚未入账，可 poll）
    // 时回退 totalUsage（带 runId 时 totalUsage 覆盖该 run + 窗口内 subagent）。未传 runId 用 totalUsage。
    const fromTotal = normalizeUsage(resp.data.totalUsage);
    const matchedRun = opts?.runId
        ? resp.data.runs?.find((r) => runUsageId(r) === opts.runId)
        : undefined;
    const fromMatchedRun = matchedRun?.usage ? normalizeUsage(matchedRun.usage) : null;
    const firstRunUsage = resp.data.runs?.[0]?.usage;
    const fromFirstRun = firstRunUsage ? normalizeUsage(firstRunUsage) : null;
    const usage = opts?.runId ? (fromMatchedRun ?? fromTotal) : (fromTotal ?? fromFirstRun);
    return {
        ok: true,
        totalTokens: usage?.totalTokens,
        usage: usage ?? undefined,
    };
}

export interface CursorAgentListItem {
    id: string;
    name?: string;
    status?: string;
    url?: string;
    latestRunId?: string;
}

export interface CursorAgentListResult {
    ok: boolean;
    items?: CursorAgentListItem[];
    error?: string;
    status?: number;
    retryable?: boolean;
}

export type CursorAgentArchiveCode = 'ok' | 'already_archived' | 'not_found' | 'error';

export interface CursorAgentArchiveResult {
    ok: boolean;
    result: CursorAgentArchiveCode;
    id?: string;
    error?: string;
    status?: number;
    retryable?: boolean;
}

interface CursorAgentListResponse {
    items?: Array<{
        id?: string;
        name?: string;
        status?: string;
        url?: string;
        latestRunId?: string;
    }>;
    error?: string | { code?: string; message?: string };
}

interface CursorAgentGetResponse {
    id?: string;
    status?: string;
    error?: string | { code?: string; message?: string };
}

function isCursorRetryableStatus(status: number): boolean {
    return status === 429 || status >= 500;
}

function parseCursorAgentListItem(raw: {
    id?: string;
    name?: string;
    status?: string;
    url?: string;
    latestRunId?: string;
}): CursorAgentListItem | null {
    const id = raw.id?.trim() ?? '';
    if (!id) {
        return null;
    }
    return {
        id,
        name: raw.name?.trim() || undefined,
        status: raw.status?.trim() || undefined,
        url: raw.url?.trim() || undefined,
        latestRunId: raw.latestRunId?.trim() || undefined,
    };
}

/** GET /v1/agents?prUrl= — 仅返回该 API key 名下的 agents */
export async function listCursorAgents(
    apiKey: SecretLike,
    opts: { prUrl: string; includeArchived?: boolean; limit?: number },
): Promise<CursorAgentListResult> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { ok: false, error: 'CURSOR_API_KEY not configured' };
    }
    const prUrl = opts.prUrl.trim();
    if (!prUrl) {
        return { ok: false, error: 'prUrl required' };
    }
    const params = new URLSearchParams({ prUrl });
    if (opts.includeArchived === false) {
        params.set('includeArchived', 'false');
    }
    if (opts.limit != null && opts.limit > 0) {
        params.set('limit', String(Math.min(100, Math.floor(opts.limit))));
    }
    const resp = await cursorFetch<CursorAgentListResponse>(
        resolved,
        `/agents?${params.toString()}`,
    );
    if (!resp.ok) {
        return {
            ok: false,
            error: formatCursorApiError(resp.data.error, resp.text.slice(0, 300), resp.status),
            status: resp.status,
            // status 0 = 网络瞬断，与 429/5xx 一样可重试
            retryable: resp.status === 0 || isCursorRetryableStatus(resp.status),
        };
    }
    const items: CursorAgentListItem[] = [];
    for (const raw of resp.data.items ?? []) {
        const item = parseCursorAgentListItem(raw);
        if (item) {
            items.push(item);
        }
    }
    return { ok: true, items };
}

/**
 * 软归档 Cloud Agent。先读状态：已 ARCHIVED 则 already_archived、不再 POST。
 * 200 幂等；404 not_found；POST 400 视为已不可归档（already_archived / skip）；429/5xx retryable。
 */
export async function archiveCursorAgent(
    apiKey: SecretLike,
    agentId: string,
): Promise<CursorAgentArchiveResult> {
    const resolved = await resolveSecret(apiKey);
    if (!resolved) {
        return { ok: false, result: 'error', error: 'CURSOR_API_KEY not configured' };
    }
    const id = agentId.trim();
    if (!id) {
        return { ok: false, result: 'error', error: 'agentId required' };
    }
    const encoded = encodeURIComponent(id);
    const current = await cursorFetch<CursorAgentGetResponse>(resolved, `/agents/${encoded}`);
    if (current.status === 404) {
        return { ok: false, result: 'not_found', status: 404, retryable: false };
    }
    if (!current.ok) {
        return {
            ok: false,
            result: 'error',
            status: current.status,
            // status 0 = 网络瞬断，与 429/5xx 一样可重试
            retryable: current.status === 0 || isCursorRetryableStatus(current.status),
            error: formatCursorApiError(
                current.data.error,
                current.text.slice(0, 300),
                current.status,
            ),
        };
    }
    if ((current.data.status ?? '').toUpperCase() === 'ARCHIVED') {
        return { ok: true, result: 'already_archived', id: current.data.id?.trim() || id };
    }
    const resp = await cursorFetch<{
        id?: string;
        error?: string | { code?: string; message?: string };
    }>(resolved, `/agents/${encoded}/archive`, { method: 'POST' });
    if (resp.status === 404) {
        return { ok: false, result: 'not_found', status: 404, retryable: false };
    }
    // Cursor 对已清理 / 不可再 archive 的 agent 常回 400；当 skip，避免 Observability error + 误标失败
    if (resp.status === 400) {
        return {
            ok: true,
            result: 'already_archived',
            id: current.data.id?.trim() || id,
            status: 400,
        };
    }
    if (!resp.ok) {
        return {
            ok: false,
            result: 'error',
            status: resp.status,
            // status 0 = 网络瞬断，与 429/5xx 一样可重试
            retryable: resp.status === 0 || isCursorRetryableStatus(resp.status),
            error: formatCursorApiError(resp.data.error, resp.text.slice(0, 300), resp.status),
        };
    }
    return { ok: true, result: 'ok', id: resp.data.id?.trim() || id, status: resp.status };
}
