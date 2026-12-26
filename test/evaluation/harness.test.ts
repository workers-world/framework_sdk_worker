import { describe, expect, it } from 'vitest';
import { regradeEvalTrials, runEvalMatrix } from '../../src/evaluation/harness.js';
import { evaluationFail, evaluationPass } from '../../src/evaluation/result.js';
import { gradeWave1Task, WAVE1_EVAL_TASKS } from '../../src/evaluation/wave1-suite.js';
import { INTAKE_KIND_OPS_DLQ, KNOWN_INTAKE_KINDS } from '../../src/intake/kinds.js';
import { isDeadLetterQueueName } from '../../src/intake/queue-dlq.js';

describe('runEvalMatrix', () => {
    it('runs N trials and matches expectPass', async () => {
        const matrix = await runEvalMatrix({
            tasks: [
                {
                    id: 't1',
                    suite: 'regression',
                    title: 'always pass',
                    input: 1,
                    expectPass: true,
                },
            ],
            trials: 3,
            nowIso: '2026-12-26T00:00:00.000Z',
            grader: () => evaluationPass('ok'),
        });
        expect(matrix.rows[0]?.trials).toBe(3);
        expect(matrix.rows[0]?.passCount).toBe(3);
        expect(matrix.rows[0]?.matchedAll).toBe(true);
        expect(matrix.passRate).toBe(1);
    });

    it('records fail and unmatched expect', async () => {
        const matrix = await runEvalMatrix({
            tasks: [
                {
                    id: 't2',
                    suite: 'capability',
                    title: 'should fail',
                    input: 0,
                    expectPass: true,
                },
            ],
            grader: () => evaluationFail('x', 'nope'),
        });
        expect(matrix.rows[0]?.failCount).toBe(1);
        expect(matrix.rows[0]?.matchedAll).toBe(false);
    });

    it('wave1 fixtures: 3 invest chains + sch1 gates match expectPass', async () => {
        const matrix = await regradeEvalTrials(
            WAVE1_EVAL_TASKS,
            (input) => gradeWave1Task(input),
            2,
        );
        expect(matrix.rows.length).toBeGreaterThanOrEqual(5);
        for (const row of matrix.rows) {
            expect(row.matchedAll, row.taskId).toBe(true);
        }
        const invest = matrix.rows.filter(
            (r) => r.taskId.startsWith('invest.') || r.taskId.startsWith('desk.'),
        );
        const sch1 = matrix.rows.filter((r) => r.taskId.startsWith('sch1.'));
        expect(invest.length).toBeGreaterThanOrEqual(3);
        expect(sch1.length).toBeGreaterThanOrEqual(2);
    });
});

describe('ops.dlq', () => {
    it('registers kind and detects dlq queue names', () => {
        expect(KNOWN_INTAKE_KINDS).toContain(INTAKE_KIND_OPS_DLQ);
        expect(isDeadLetterQueueName('invest-llm-pending-dlq')).toBe(true);
        expect(isDeadLetterQueueName('invest-llm-pending')).toBe(false);
    });
});
