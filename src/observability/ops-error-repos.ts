/**
 * Observability `$workers.scriptName` → GitHub 仓 URL。
 * 默认 workers-world/{scriptName}；仅 overlay 例外（script ≠ 仓名）。
 */

export interface OpsErrorRepoRef {
    owner: string;
    repo: string;
    url: string;
}

const DEFAULT_OWNER = 'workers-world';

/** CF script 名与 GitHub 仓名不一致时的例外表 */
export const OPS_ERROR_SCRIPT_REPO_OVERLAY: Record<string, { owner: string; repo: string }> = {
    // 预留：scriptName 与仓名分叉时在此登记，勿把全量 Worker 写死进默认路径
};

function githubUrl(owner: string, repo: string): string {
    return `https://github.com/${owner}/${repo}`;
}

/** 解析单个 script 对应仓；空 script 返回 undefined */
export function resolveOpsErrorRepo(
    scriptName: string,
    overlay: Record<string, { owner: string; repo: string }> = OPS_ERROR_SCRIPT_REPO_OVERLAY,
): OpsErrorRepoRef | undefined {
    const script = scriptName.trim();
    if (!script) {
        return undefined;
    }
    const mapped = overlay[script];
    const owner = mapped?.owner ?? DEFAULT_OWNER;
    const repo = mapped?.repo ?? script;
    return { owner, repo, url: githubUrl(owner, repo) };
}

/**
 * 诊断工作区仓集合：涉案 Worker + framework_sdk_worker；stack/文本里点名的第三仓才追加。
 * 上限 3，避免 Sandbox 拉全 org。
 */
export function resolveOpsErrorDiagnoseRepos(input: {
    scriptName: string;
    extraHints?: string[];
    overlay?: Record<string, { owner: string; repo: string }>;
}): OpsErrorRepoRef[] {
    const overlay = input.overlay ?? OPS_ERROR_SCRIPT_REPO_OVERLAY;
    const out: OpsErrorRepoRef[] = [];
    const seen = new Set<string>();
    const push = (name: string) => {
        const ref = resolveOpsErrorRepo(name, overlay);
        if (!ref) {
            return;
        }
        const key = `${ref.owner}/${ref.repo}`;
        if (seen.has(key) || out.length >= 3) {
            return;
        }
        seen.add(key);
        out.push(ref);
    };
    push(input.scriptName);
    push('framework_sdk_worker');
    for (const hint of input.extraHints ?? []) {
        const trimmed = hint.trim();
        if (!trimmed) {
            continue;
        }
        if (trimmed === 'framework_sdk_ui' || trimmed === 'framework_sdk_worker') {
            push(trimmed);
            continue;
        }
        if (/^[a-z0-9][a-z0-9._-]{1,80}$/i.test(trimmed)) {
            push(trimmed);
        }
    }
    return out;
}

/** 从 stack / slim 文本里抽出可能的第三仓名 */
export function extractRepoHintsFromText(text: string): string[] {
    const hints = new Set<string>();
    const re = /\b(framework_sdk_ui|framework_sdk_worker|[a-z0-9][a-z0-9-]{1,60}-worker)\b/gi;
    for (const match of text.matchAll(re)) {
        if (match[1]) {
            hints.add(match[1]);
        }
    }
    return [...hints];
}
