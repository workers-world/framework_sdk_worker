/**
 * Workflow run 级失败闸：业务步骤失败（step 平台态 completed 但结果失败）时，
 * 实例必须以 errored 终态结束，而不是 complete。
 *
 * durable 原则：失败明细必须来自 durable 数据（step.do 的缓存返回值、末步 payload、DB），
 * 在 run 主体（step 外）的线性代码里记账/判定是 replay 安全的；勿在 step 体内往实例字段记账。
 */
import { isWorkflowStepError, workflowStepMessage } from './step-result.js';

export interface WorkflowRunFailure {
    /** step 名或业务标识（如 `03-仓-foo/bar`） */
    step: string;
    /** 人读失败原因（建议中文） */
    message: string;
}

/**
 * run 末尾调用：failures 非空即 throw，让 Workflow 实例置 errored。
 * 无失败时静默返回。错误信息列出前 5 条失败并带总数，避免 64+ 失败刷爆错误串。
 */
export function throwIfWorkflowRunFailed(
    failures: readonly WorkflowRunFailure[],
    context?: Record<string, unknown>,
): void {
    if (failures.length === 0) {
        return;
    }
    const shown = failures.slice(0, 5).map((f) => `[${f.step}] ${f.message}`);
    if (failures.length > shown.length) {
        shown.push(`…等共 ${failures.length} 个失败`);
    }
    const hasContext = context && Object.keys(context).length > 0;
    const suffix = hasContext ? ` | ${JSON.stringify(context)}` : '';
    throw new Error(
        `workflow run failed: ${failures.length} 个业务失败，实例置 errored；${shown.join('；')}${suffix}`,
    );
}

/**
 * 收集 run 内各 step 的失败并统一在末尾放行/拦截。
 * 两种记账路径都要求 durable：
 * - `track`：喂 step.do 的返回信封，status==='error' 记为失败（replay 时缓存返回重走本调用）；
 * - `mark`：基于 durable 数据（末步 payload / DB 查询）在 run 主体直接记一条。
 */
export class WorkflowRunGate {
    private readonly items: WorkflowRunFailure[] = [];

    /** 从 step.do 返回信封记账；非信封 / ok / skipped 均忽略 */
    track(step: string, output: unknown): this {
        if (isWorkflowStepError(output)) {
            this.items.push({
                step,
                message: workflowStepMessage(output) ?? 'step error',
            });
        }
        return this;
    }

    /** 直接记一条失败；只可在 run 主体（step 外）基于 durable 数据调用，勿在 step 体内调用 */
    mark(step: string, message: string): this {
        this.items.push({ step, message });
        return this;
    }

    get failures(): readonly WorkflowRunFailure[] {
        return this.items;
    }

    /** run 末尾调用：有失败即 throw（实例 errored），无失败静默返回 */
    finalize(context?: Record<string, unknown>): void {
        throwIfWorkflowRunFailed(this.items, context);
    }
}
