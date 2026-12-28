/**
 * 运行时 ops.error 诊断契约：OpenCode / 调用方输出的 isBug JSON。
 * 上游：cod1 diagnose、orchestrator CFObservabilityDiagnosePipeline。
 * 不变量：禁止把组装后的 tal1 JSON 当匹配键；suspectedFiles 为仓内相对路径。
 */

export interface OpsErrorDiagnosis {
    isBug: boolean;
    rootCause: string;
    recommendation: string;
    suspectedFiles: string[];
    noiseClass?: string;
    relatedServices?: string[];
}

export interface OpsErrorDiagnosisValidation {
    ok: boolean;
    reason?: string;
    diagnosis?: OpsErrorDiagnosis;
}

function asTrimmed(raw: unknown): string {
    return typeof raw === 'string' ? raw.trim() : '';
}

function asStringList(raw: unknown, max: number): string[] {
    if (!Array.isArray(raw)) {
        return [];
    }
    const out: string[] = [];
    for (const item of raw) {
        const text = asTrimmed(item);
        if (!text) {
            continue;
        }
        out.push(text.replace(/^\.\//, ''));
        if (out.length >= max) {
            break;
        }
    }
    return out;
}

/** 从未知 JSON 校验诊断对象 */
export function validateOpsErrorDiagnosis(raw: unknown): OpsErrorDiagnosisValidation {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ok: false, reason: '诊断不是对象' };
    }
    const rec = raw as Record<string, unknown>;
    if (typeof rec.isBug !== 'boolean') {
        return { ok: false, reason: '缺少 isBug' };
    }
    const rootCause = asTrimmed(rec.rootCause);
    if (!rootCause) {
        return { ok: false, reason: '缺少 rootCause' };
    }
    const recommendation = asTrimmed(rec.recommendation);
    if (!recommendation) {
        return { ok: false, reason: '缺少 recommendation' };
    }
    const suspectedFiles = asStringList(rec.suspectedFiles, 8);
    if (rec.isBug && suspectedFiles.length === 0) {
        return { ok: false, reason: 'isBug=true 时缺少 suspectedFiles' };
    }
    const diagnosis: OpsErrorDiagnosis = {
        isBug: rec.isBug,
        rootCause,
        recommendation,
        suspectedFiles,
    };
    const noiseClass = asTrimmed(rec.noiseClass);
    if (noiseClass) {
        diagnosis.noiseClass = noiseClass;
    }
    const related = asStringList(rec.relatedServices, 6);
    if (related.length > 0) {
        diagnosis.relatedServices = related;
    }
    return { ok: true, diagnosis };
}

/** 从 Agent 文本中提取唯一 JSON 对象 */
export function extractJsonObjectFromText(text: string): unknown | null {
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
    const candidate = fenced?.[1]?.trim() || text;
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start < 0 || end <= start) {
        return null;
    }
    try {
        return JSON.parse(candidate.slice(start, end + 1));
    } catch {
        return null;
    }
}

export function parseOpsErrorDiagnosisText(text: string): OpsErrorDiagnosisValidation {
    const raw = extractJsonObjectFromText(text);
    if (raw == null) {
        return { ok: false, reason: '无法解析 JSON' };
    }
    return validateOpsErrorDiagnosis(raw);
}

/** 诊断 prompt：clone 后的迷你工作区对照 slim 日志 */
export function buildOpsErrorDiagnosePrompt(input: {
    scriptName: string;
    message: string;
    count: number;
    repos: string[];
    slimLogs: unknown;
    r2Key?: string;
}): string {
    return [
        '你是 Cloudflare Worker 运行时错误诊断员。工作区是若干 Git 仓的兄弟目录（类似缩小版本地 cloudflare_work）。',
        '根据 slim 平台日志与已检出源码，判断是否代码 bug。只读，禁止改文件、禁止 git commit/push。',
        '必须输出**唯一** JSON 对象（可包在 ```json 代码块内），字段：',
        'isBug(boolean), rootCause, recommendation, suspectedFiles(相对已检出仓的路径，可带仓名前缀如 framework_sdk_worker/src/...), noiseClass(可选), relatedServices(可选数组)。',
        '禁止编造日志中不存在的字段；suspectedFiles 必须是工作区内真实相对路径。',
        '平台瞬时错误、配额限流、已知可忽略噪声：isBug=false，suspectedFiles 可空。',
        '',
        `scriptName：${input.scriptName}`,
        `原生 message：${input.message}`,
        `count：${input.count}`,
        `repos：${input.repos.join(', ')}`,
        input.r2Key ? `r2Key：${input.r2Key}` : '',
        '',
        'slimLogs:',
        JSON.stringify(input.slimLogs, null, 2),
    ]
        .filter((line) => line !== '')
        .join('\n');
}
