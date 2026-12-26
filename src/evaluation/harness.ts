/**
 * 职责：eval harness——同一 task 跑 N trial、grader 打分、汇总矩阵。
 * 上游：mok1 / 业务仓 fixture；CI 与 Admin 矩阵。
 * 下游：EvaluationResult。
 * 不变量：grader 必须纯函数或显式注入；不访问 env；trial 次数 ≥ 1。
 */

import type { EvaluationResult } from './result.js';
import { clampEvalScore } from './result.js';

export type EvalGraderKind = 'code' | 'outcome' | 'rubric' | 'human';

export interface EvalTask<TInput = unknown> {
    id: string;
    suite: 'regression' | 'capability';
    title: string;
    input: TInput;
    /** 期望 pass；缺省只记录实际结果 */
    expectPass?: boolean;
}

export interface EvalTrialResult {
    taskId: string;
    trial: number;
    result: EvaluationResult;
    matchedExpect: boolean | null;
}

export interface EvalMatrixRow {
    taskId: string;
    suite: EvalTask['suite'];
    title: string;
    trials: number;
    passCount: number;
    failCount: number;
    passRate: number;
    meanScore: number;
    expectPass: boolean | null;
    matchedAll: boolean | null;
}

export interface EvalMatrix {
    generatedAt: string;
    rows: EvalMatrixRow[];
    trials: EvalTrialResult[];
    passRate: number;
}

export type EvalGrader<TInput = unknown> = (
    input: TInput,
    task: EvalTask<TInput>,
) => EvaluationResult | Promise<EvaluationResult>;

export interface RunEvalMatrixOptions<TInput = unknown> {
    tasks: Array<EvalTask<TInput>>;
    grader: EvalGrader<TInput>;
    trials?: number;
    nowIso?: string;
}

function matchedExpect(task: EvalTask, result: EvaluationResult): boolean | null {
    if (task.expectPass == null) {
        return null;
    }
    return result.pass === task.expectPass;
}

/**
 * 对 tasks 逐条跑 trials 次 grader，产出矩阵。
 */
export async function runEvalMatrix<TInput>(
    opts: RunEvalMatrixOptions<TInput>,
): Promise<EvalMatrix> {
    const trialCount = Math.max(1, Math.floor(opts.trials ?? 1));
    const trials: EvalTrialResult[] = [];
    const rows: EvalMatrixRow[] = [];

    for (const task of opts.tasks) {
        let passCount = 0;
        let scoreSum = 0;
        let matchedAll: boolean | null = task.expectPass == null ? null : true;
        for (let i = 1; i <= trialCount; i += 1) {
            const result = await opts.grader(task.input, task);
            const normalized: EvaluationResult = {
                pass: Boolean(result.pass),
                score: clampEvalScore(result.score),
                feedback: String(result.feedback ?? ''),
                violations: Array.isArray(result.violations) ? result.violations : [],
            };
            const match = matchedExpect(task, normalized);
            if (normalized.pass) {
                passCount += 1;
            }
            scoreSum += normalized.score;
            if (match === false) {
                matchedAll = false;
            }
            trials.push({
                taskId: task.id,
                trial: i,
                result: normalized,
                matchedExpect: match,
            });
        }
        const failCount = trialCount - passCount;
        rows.push({
            taskId: task.id,
            suite: task.suite,
            title: task.title,
            trials: trialCount,
            passCount,
            failCount,
            passRate: passCount / trialCount,
            meanScore: scoreSum / trialCount,
            expectPass: task.expectPass ?? null,
            matchedAll,
        });
    }

    const totalTrials = trials.length;
    const totalPass = trials.filter((t) => t.result.pass).length;
    return {
        generatedAt: opts.nowIso ?? new Date().toISOString(),
        rows,
        trials,
        passRate: totalTrials === 0 ? 0 : totalPass / totalTrials,
    };
}

/** 离线 regrade：对已存 trial 输入重跑 grader，不重放 Agent 轨迹。 */
export async function regradeEvalTrials<TInput>(
    tasks: Array<EvalTask<TInput>>,
    grader: EvalGrader<TInput>,
    trials = 1,
): Promise<EvalMatrix> {
    return runEvalMatrix({ tasks, grader, trials });
}
