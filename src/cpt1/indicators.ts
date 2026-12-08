/**
 * cpt1 技术指标客户端（路径常量与库 token 一致）。
 *
 * 上游：decision-desk / strategy-monitor 等。
 * 下游：SVC_CPT1 → /cpt1/v1/indicators[/{name}] → compute_python pandas-ta-classic。
 * 不变量：name 全小写库函数名；禁止别名路径；公式不在 SDK。
 */

import { resolveSecret, type SecretLike } from '../secrets/resolve.js';

/** 对外集合路径（catalog GET / 批量 POST） */
export const CPT1_INDICATORS_PATH = '/cpt1/v1/indicators';

const NAME_RE = /^[a-z][a-z0-9_]*$/;

export type Cpt1IndicatorsEnv = {
    SVC_CPT1?: Fetcher;
    CPT1_ADMIN_TOKEN?: SecretLike;
    /** strategy-monitor 等存量绑定名 */
    ADMIN_TOKEN?: SecretLike;
};

export type Cpt1IndicatorBar = {
    date?: string;
    open?: number;
    high?: number;
    low?: number;
    close: number;
    volume?: number;
};

export type Cpt1IndicatorRequest = {
    id?: string;
    name: string;
    params?: Record<string, unknown>;
};

const DEFAULT_TIMEOUT_MS = 30_000;

function assertIndicatorName(name: string): void {
    if (!NAME_RE.test(name)) {
        throw new Error(`invalid indicator name: ${name}`);
    }
}

export function cpt1IndicatorPath(name: string): string {
    assertIndicatorName(name);
    return `${CPT1_INDICATORS_PATH}/${name}`;
}

async function authHeaders(token: SecretLike | undefined): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };
    if (token) {
        const resolved = await resolveSecret(token);
        if (resolved) {
            headers.Authorization = `Bearer ${resolved}`;
        }
    }
    return headers;
}

function pickToken(env: Cpt1IndicatorsEnv): SecretLike | undefined {
    return env.CPT1_ADMIN_TOKEN ?? env.ADMIN_TOKEN;
}

/**
 * 底层 fetch：path 须以 /cpt1/v1/ 开头（如 CPT1_INDICATORS_PATH）。
 */
export async function callCpt1Indicators(
    env: Cpt1IndicatorsEnv,
    method: string,
    path: string,
    body?: unknown,
    timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
    if (!env.SVC_CPT1) {
        return new Response(JSON.stringify({ error: 'SVC_CPT1_not_configured' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
        });
    }
    const url = new URL(path, 'https://cpt1/');
    const headers = await authHeaders(pickToken(env));
    return env.SVC_CPT1.fetch(
        new Request(url.toString(), {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(timeoutMs),
        }),
    );
}

/** GET /cpt1/v1/indicators — catalog */
export function listCpt1Indicators(env: Cpt1IndicatorsEnv): Promise<Response> {
    return callCpt1Indicators(env, 'GET', CPT1_INDICATORS_PATH);
}

/** GET /cpt1/v1/indicators/{name} */
export function getCpt1Indicator(env: Cpt1IndicatorsEnv, name: string): Promise<Response> {
    return callCpt1Indicators(env, 'GET', cpt1IndicatorPath(name));
}

/** POST /cpt1/v1/indicators/{name} */
export function computeCpt1Indicator(
    env: Cpt1IndicatorsEnv,
    name: string,
    bars: Cpt1IndicatorBar[],
    params: Record<string, unknown> = {},
): Promise<Response> {
    return callCpt1Indicators(env, 'POST', cpt1IndicatorPath(name), { bars, params });
}

/** POST /cpt1/v1/indicators — 同 bars 批量 */
export function computeCpt1IndicatorsBatch(
    env: Cpt1IndicatorsEnv,
    bars: Cpt1IndicatorBar[],
    requests: Cpt1IndicatorRequest[],
): Promise<Response> {
    for (const r of requests) {
        assertIndicatorName(r.name);
    }
    return callCpt1Indicators(env, 'POST', CPT1_INDICATORS_PATH, { bars, requests });
}
