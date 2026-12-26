/**
 * 职责：Hybrid Evaluator 共用评判结果（与 orchestrator EvaluationResult 对齐）。
 * 上游：eval harness、业务 hard-rule grader。
 * 下游：无（纯类型 + 归一化）。
 * 不变量：pass 由 grader 决定；score 夹在 0–100。
 */

export type ViolationSeverity = 'hard' | 'soft';

export interface EvaluationViolation {
    ruleId: string;
    message: string;
    severity: ViolationSeverity;
}

export interface EvaluationResult {
    pass: boolean;
    score: number;
    feedback: string;
    violations: EvaluationViolation[];
}

export function clampEvalScore(score: number): number {
    if (!Number.isFinite(score)) {
        return 0;
    }
    if (score < 0) {
        return 0;
    }
    if (score > 100) {
        return 100;
    }
    return score;
}

export function evaluationPass(feedback = 'ok'): EvaluationResult {
    return { pass: true, score: 100, feedback, violations: [] };
}

export function evaluationFail(ruleId: string, message: string, score = 0): EvaluationResult {
    return {
        pass: false,
        score: clampEvalScore(score),
        feedback: message,
        violations: [{ ruleId, message, severity: 'hard' }],
    };
}
