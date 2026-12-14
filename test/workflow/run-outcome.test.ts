import { describe, expect, it } from 'vitest';
import {
    throwIfWorkflowRunFailed,
    type WorkflowRunFailure,
    WorkflowRunGate,
} from '../../src/workflow/run-outcome.js';
import {
    workflowStepErr,
    workflowStepOk,
    workflowStepSkip,
} from '../../src/workflow/step-result.js';

describe('throwIfWorkflowRunFailed', () => {
    it('无失败静默返回', () => {
        expect(() => throwIfWorkflowRunFailed([])).not.toThrow();
        expect(() => throwIfWorkflowRunFailed([], { scanId: 'S1' })).not.toThrow();
    });

    it('有失败 throw 且带总数与 context', () => {
        const failures: WorkflowRunFailure[] = [{ step: '03-仓-a', message: 'clone 超时' }];
        expect(() => throwIfWorkflowRunFailed(failures, { scanId: 'S1' })).toThrowError(
            'workflow run failed: 1 个业务失败，实例置 errored；[03-仓-a] clone 超时 | {"scanId":"S1"}',
        );
    });

    it('超过 5 条截断并列出总数', () => {
        const failures = Array.from({ length: 7 }, (_, i) => ({
            step: `step-${i + 1}`,
            message: `失败 ${i + 1}`,
        }));
        try {
            throwIfWorkflowRunFailed(failures);
            expect.unreachable('应 throw');
        } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            expect(msg).toContain('…等共 7 个失败');
            expect(msg).toContain('[step-5] 失败 5');
            expect(msg).not.toContain('[step-6]');
        }
    });

    it('空 context 不拼 suffix', () => {
        expect(() => throwIfWorkflowRunFailed([{ step: 's', message: 'm' }], {})).toThrowError(
            /实例置 errored；\[s\] m$/,
        );
    });
});

describe('WorkflowRunGate', () => {
    it('track 只认 error 信封', () => {
        const gate = new WorkflowRunGate();
        gate.track('s1', workflowStepOk('ok', { a: 1 }));
        gate.track('s2', workflowStepSkip('skip'));
        gate.track('s3', { status: 'ok', message: '非信封 raw', payload: {} });
        gate.track('s4', { foo: 1 });
        gate.track('s5', workflowStepErr('LLM 超时', { code: 'timeout' }));
        expect(gate.failures).toEqual([{ step: 's5', message: 'LLM 超时' }]);
    });

    it('track 的 message 缺失时回退 step error', () => {
        const gate = new WorkflowRunGate();
        gate.track('s1', { status: 'error', message: '', payload: {} });
        expect(gate.failures).toEqual([{ step: 's1', message: 'step error' }]);
    });

    it('mark 与 track 混用、finalize throw', () => {
        const gate = new WorkflowRunGate();
        gate.track('01-扫描', workflowStepOk('done'));
        gate.mark('05-完成', 'completed=0 failed=3 skipped=0 running=0');
        expect(() => gate.finalize({ scanId: 'S2' })).toThrowError(
            'workflow run failed: 1 个业务失败，实例置 errored；[05-完成] completed=0 failed=3 skipped=0 running=0 | {"scanId":"S2"}',
        );
    });

    it('无失败 finalize 静默', () => {
        const gate = new WorkflowRunGate();
        gate.track('01-扫描', workflowStepOk('done'));
        expect(() => gate.finalize()).not.toThrow();
    });
});
