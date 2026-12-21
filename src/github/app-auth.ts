/**
 * GitHub App 认证：App JWT（RS256，≤10 分钟）→ installation access token（进程内缓存）。
 * 上游：需要代表 App 安装身份调用 GitHub API 的 Worker。
 * 下游：github/client（ghFetch）。
 * 不变量：私钥须为 PKCS#8 PEM；token 缓存提前 60s 刷新；配置缺失抛错。
 */

import { resolveSecret, type SecretLike } from '../secrets/resolve.js';
import { ghFetchWithRetry } from './client.js';
import { GITHUB_API_VERSION } from './octokit.js';

const TOKEN_CACHE = new Map<string, { token: string; expiresAtMs: number }>();

/** 未安装 App 的仓：进程内负缓存，避免 cron 每几分钟重复 GET /installation 打 404 span。 */
export const GITHUB_APP_NOT_INSTALLED_TTL_MS = 6 * 60 * 60 * 1000;
const NOT_INSTALLED_CACHE = new Map<string, number>();

function notInstalledCacheKey(appId: string, owner: string, repo: string): string {
    return `${appId}:${owner.trim().toLowerCase()}/${repo.trim().toLowerCase()}`;
}

function isNotInstalledCached(appId: string, owner: string, repo: string): boolean {
    const key = notInstalledCacheKey(appId, owner, repo);
    const expiresAtMs = NOT_INSTALLED_CACHE.get(key);
    if (expiresAtMs == null) {
        return false;
    }
    if (expiresAtMs <= Date.now()) {
        NOT_INSTALLED_CACHE.delete(key);
        return false;
    }
    return true;
}

function rememberNotInstalled(appId: string, owner: string, repo: string): void {
    NOT_INSTALLED_CACHE.set(
        notInstalledCacheKey(appId, owner, repo),
        Date.now() + GITHUB_APP_NOT_INSTALLED_TTL_MS,
    );
}

function forgetNotInstalled(appId: string, owner: string, repo: string): void {
    NOT_INSTALLED_CACHE.delete(notInstalledCacheKey(appId, owner, repo));
}

export interface GithubAppConfig {
    appId: string;
    /** PKCS#8 PEM（.env 里 \n 转义会被归一化） */
    privateKeyPem: string;
}

function requireConfig(config: GithubAppConfig): GithubAppConfig {
    const appId = config.appId?.trim();
    const privateKeyPem = config.privateKeyPem?.trim();
    if (!appId || !privateKeyPem) {
        throw new Error('GitHub App 未配置：appId / privateKeyPem 缺失');
    }
    return { appId, privateKeyPem };
}

function normalizePem(pem: string): string {
    return pem.replace(/\\n/g, '\n').trim();
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
    const b64 = normalizePem(pem)
        .replace(/-----BEGIN [^-]+-----/, '')
        .replace(/-----END [^-]+-----/, '')
        .replace(/\s+/g, '');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

function base64UrlEncode(data: ArrayBuffer | string): string {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
    let binary = '';
    for (const b of bytes) {
        binary += String.fromCharCode(b);
    }
    const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_');
    let end = encoded.length;
    while (end > 0 && encoded[end - 1] === '=') {
        end -= 1;
    }
    return encoded.slice(0, end);
}

/** 签发 GitHub App JWT（≤10 分钟）。 */
export async function createGithubAppJwt(config: GithubAppConfig): Promise<string> {
    const { appId, privateKeyPem } = requireConfig(config);
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'RS256', typ: 'JWT' };
    const payload = { iat: now - 60, exp: now + 9 * 60, iss: appId };
    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const signingInput = `${encodedHeader}.${encodedPayload}`;

    const key = await crypto.subtle.importKey(
        'pkcs8',
        pemToArrayBuffer(privateKeyPem),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['sign'],
    );
    const signature = await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        key,
        new TextEncoder().encode(signingInput),
    );
    return `${signingInput}.${base64UrlEncode(signature)}`;
}

export interface GithubAppAuth {
    /** 获取 installation access token（缓存至过期前 60s） */
    getInstallationToken(installationId: number): Promise<string>;
    /** 失效某 installation 的缓存 token（401 时调用） */
    invalidate(installationId: number): void;
}

/**
 * 创建 App 认证实例。fetchImpl 可注入（测试）。
 * 缓存键 = `appId:installationId`，多 App 共存安全。
 */
export function createGithubAppAuth(
    config: GithubAppConfig,
    fetchImpl: typeof fetch = fetch,
): GithubAppAuth {
    const cacheKey = `${requireConfig(config).appId}:`;
    return {
        async getInstallationToken(installationId: number): Promise<string> {
            const key = `${cacheKey}${installationId}`;
            const cached = TOKEN_CACHE.get(key);
            if (cached && cached.expiresAtMs > Date.now() + 60_000) {
                return cached.token;
            }
            const jwt = await createGithubAppJwt(config);
            const resp = await fetchImpl(
                `https://api.github.com/app/installations/${installationId}/access_tokens`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${jwt}`,
                        Accept: 'application/vnd.github+json',
                        'User-Agent': 'framework-sdk-worker',
                        'X-GitHub-Api-Version': GITHUB_API_VERSION,
                    },
                },
            );
            if (!resp.ok) {
                const text = await resp.text();
                throw new Error(
                    `GitHub App installation token 失败 HTTP ${resp.status}: ${text.slice(0, 200)}`,
                );
            }
            const data = (await resp.json()) as { token: string; expires_at: string };
            const expiresAtMs = Date.parse(data.expires_at) || Date.now() + 50 * 60_000;
            TOKEN_CACHE.set(key, { token: data.token, expiresAtMs });
            return data.token;
        },
        invalidate(installationId: number): void {
            TOKEN_CACHE.delete(`${cacheKey}${installationId}`);
        },
    };
}

// ===== repo 级 App 身份解析（各 Worker 手写实现收敛于此） =====

/** 从 env（支持 SecretLike）解析 App 配置；缺 key 返回 error 而非抛错。 */
export async function loadGithubAppConfigFromEnv(env: {
    GITHUB_APP_ID?: SecretLike;
    GITHUB_APP_PRIVATE_KEY?: SecretLike;
}): Promise<GithubAppConfig | { error: string }> {
    const appId = (await resolveSecret(env.GITHUB_APP_ID))?.trim();
    const privateKeyPem = (await resolveSecret(env.GITHUB_APP_PRIVATE_KEY)) ?? '';
    if (!appId) {
        return { error: 'github_app_id_missing' };
    }
    if (!privateKeyPem.trim()) {
        return { error: 'github_app_private_key_missing' };
    }
    return { appId, privateKeyPem };
}

const APP_AUTH_CACHE = new Map<string, GithubAppAuth>();

/** 同 appId 复用 auth 实例（installation token 自带缓存，此处只省对象构建）。 */
export function getOrCreateGithubAppAuth(config: GithubAppConfig): GithubAppAuth {
    const appId = requireConfig(config).appId;
    const cached = APP_AUTH_CACHE.get(appId);
    if (cached) {
        return cached;
    }
    const auth = createGithubAppAuth(config);
    APP_AUTH_CACHE.set(appId, auth);
    return auth;
}

/** Test hook: reset module-level App auth cache between vitest cases. */
export function resetGithubAppAuthCacheForTests(): void {
    APP_AUTH_CACHE.clear();
    TOKEN_CACHE.clear();
    NOT_INSTALLED_CACHE.clear();
}

/** webhook payload 里的 installation.id（无效返回 undefined）。 */
export function parseWebhookInstallationId(payload: {
    installation?: { id?: number };
}): number | undefined {
    const id = payload.installation?.id;
    return typeof id === 'number' && id > 0 ? id : undefined;
}

/**
 * 解析 repo 对应的 installation id：webhook hint 优先，
 * 否则 App JWT + `GET /repos/{owner}/{repo}/installation`（带重试）。
 */
export async function resolveInstallationIdForRepo(input: {
    appId: string;
    privateKeyPem: string;
    owner: string;
    repo: string;
    installationIdHint?: number;
}): Promise<{ installationId: number } | { error: string }> {
    const hint = input.installationIdHint;
    if (hint !== undefined && Number.isFinite(hint) && hint > 0) {
        forgetNotInstalled(input.appId, input.owner, input.repo);
        return { installationId: hint };
    }
    if (isNotInstalledCached(input.appId, input.owner, input.repo)) {
        return { error: 'github_app_not_installed_on_repo' };
    }
    const jwt = await createGithubAppJwt({
        appId: input.appId,
        privateKeyPem: input.privateKeyPem,
    });
    const url = `https://api.github.com/repos/${encodeURIComponent(input.owner)}/${encodeURIComponent(input.repo)}/installation`;
    const resp = await ghFetchWithRetry(jwt, url);
    if (!resp) {
        return { error: 'github_app_installation_lookup_network_error' };
    }
    if (resp.ok) {
        const data = (await resp.json()) as { id?: number };
        if (typeof data.id === 'number' && data.id > 0) {
            forgetNotInstalled(input.appId, input.owner, input.repo);
            return { installationId: data.id };
        }
        return { error: 'github_app_installation_id_invalid' };
    }
    if (resp.status === 404) {
        rememberNotInstalled(input.appId, input.owner, input.repo);
        return { error: 'github_app_not_installed_on_repo' };
    }
    return { error: `github_app_installation_lookup_http_${resp.status}` };
}

/** 取 installation access token（经缓存的 auth 实例）。 */
export async function getInstallationAccessToken(input: {
    appId: string;
    privateKeyPem: string;
    installationId: number;
}): Promise<{ token: string; installationId: number } | { error: string }> {
    if (!Number.isFinite(input.installationId) || input.installationId <= 0) {
        return { error: 'github_app_installation_id_invalid' };
    }
    try {
        const auth = getOrCreateGithubAppAuth({
            appId: input.appId,
            privateKeyPem: input.privateKeyPem,
        });
        const token = await auth.getInstallationToken(input.installationId);
        return { token, installationId: input.installationId };
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { error: `github_app_installation_token_failed:${message.slice(0, 200)}` };
    }
}

/** repo → installation id → access token 一站式。 */
export async function getInstallationAccessTokenForRepo(input: {
    appId: string;
    privateKeyPem: string;
    owner: string;
    repo: string;
    installationIdHint?: number;
}): Promise<{ token: string; installationId: number } | { error: string }> {
    const install = await resolveInstallationIdForRepo(input);
    if ('error' in install) {
        return install;
    }
    return getInstallationAccessToken({
        appId: input.appId,
        privateKeyPem: input.privateKeyPem,
        installationId: install.installationId,
    });
}
