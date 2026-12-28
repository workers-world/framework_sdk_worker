import { describe, expect, it } from 'vitest';
import {
    extractRepoHintsFromText,
    resolveOpsErrorDiagnoseRepos,
    resolveOpsErrorRepo,
} from '../../src/observability/ops-error-repos.js';

describe('ops-error-repos', () => {
    it('默认 scriptName 映射 workers-world 同名仓', () => {
        expect(resolveOpsErrorRepo('email-rule-worker')?.url).toBe(
            'https://github.com/workers-world/email-rule-worker',
        );
    });

    it('overlay 覆盖仓名', () => {
        expect(
            resolveOpsErrorRepo('bor1', { bor1: { owner: 'workers-world', repo: 'browser_run' } })
                ?.repo,
        ).toBe('browser_run');
    });

    it('诊断仓集合含 Worker + SDK，上限 3', () => {
        const repos = resolveOpsErrorDiagnoseRepos({
            scriptName: 'notify-worker',
            extraHints: ['email-rule-worker', 'sch1'],
        });
        expect(repos.map((r) => r.repo)).toEqual([
            'notify-worker',
            'framework_sdk_worker',
            'email-rule-worker',
        ]);
    });

    it('从文本抽仓名 hint', () => {
        expect(extractRepoHintsFromText('at foo (email-rule-worker/src/a.ts)')).toContain(
            'email-rule-worker',
        );
    });
});
