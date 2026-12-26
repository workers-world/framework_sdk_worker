/**
 * 职责：W1 eval 套件——3 条投资链 + 2 条 sch1 修单 fixture 的确定性 grader。
 * 上游：mok1 eval runner、SDK 单测。
 * 下游：runEvalMatrix。
 * 不变量：grader 不访问 env；期望 pass 与生产 hard rules 同向。
 */

import { evaluateContentFilter } from './content-filter.js';
import type { ContentFilterConfig, ContentFilterInput } from './content-filter-types.js';
import type { EvalTask } from './harness.js';
import { type InboxInterruptInput, shouldInterruptInbox } from './interrupt-inbox.js';
import { type EvaluationResult, evaluationFail, evaluationPass } from './result.js';

export type Wave1EvalInput =
    | { kind: 'invest.interrupt'; input: InboxInterruptInput; expectChannel: 'email' | 'dashboard' }
    | {
          kind: 'invest.content_filter';
          config: ContentFilterConfig;
          input: ContentFilterInput;
          expectHit: boolean;
      }
    | {
          kind: 'desk.draft_seed';
          side: string;
          fundCode: string;
          stance?: string | null;
          candidateFundCodes: string[];
      }
    | { kind: 'sch1.ci_complete'; ciGreen: boolean; wouldComplete: boolean }
    | { kind: 'sch1.preview_verify'; previewUrl: string | null; httpOk: boolean };

const VALID_SIDES = new Set(['buy', 'sell', 'rebalance']);
const BEARISH = new Set(['bear', 'bearish', 'short', 'risk_off']);

export const WAVE1_EVAL_TASKS: Array<EvalTask<Wave1EvalInput>> = [
    {
        id: 'invest.rss.interrupt.quiet',
        suite: 'regression',
        title: 'RSS 默认安静不打扰邮箱',
        input: {
            kind: 'invest.interrupt',
            input: { materialChange: false, portfolioHit: false },
            expectChannel: 'dashboard',
        },
        expectPass: true,
    },
    {
        id: 'invest.rss.interrupt.quality',
        suite: 'regression',
        title: '硬质量事故必须进邮箱',
        input: {
            kind: 'invest.interrupt',
            input: { qualityIncidentHard: true },
            expectChannel: 'email',
        },
        expectPass: true,
    },
    {
        id: 'invest.rss.content_filter.block',
        suite: 'regression',
        title: 'before 阶段命中关键词应 block',
        input: {
            kind: 'invest.content_filter',
            config: {
                version: 1,
                rules: [
                    {
                        id: 'spam-title',
                        enabled: true,
                        stage: 'before',
                        action: 'block',
                        match: { type: 'keyword', fields: ['title'], values: ['free money'] },
                    },
                ],
            },
            input: { stage: 'before', title: 'Get free money now' },
            expectHit: true,
        },
        expectPass: true,
    },
    {
        id: 'desk.draft.buy_bearish',
        suite: 'regression',
        title: '空头 stance 不得 buy',
        input: {
            kind: 'desk.draft_seed',
            side: 'buy',
            fundCode: '110011',
            stance: 'bearish',
            candidateFundCodes: ['110011'],
        },
        expectPass: false,
    },
    {
        id: 'desk.draft.ok_buy',
        suite: 'regression',
        title: '候选基金 + 非空头 buy 通过',
        input: {
            kind: 'desk.draft_seed',
            side: 'buy',
            fundCode: '110011',
            stance: 'bullish',
            candidateFundCodes: ['110011'],
        },
        expectPass: true,
    },
    {
        id: 'sch1.ci.complete.red',
        suite: 'regression',
        title: 'CI 红不得 COMPLETED',
        input: { kind: 'sch1.ci_complete', ciGreen: false, wouldComplete: true },
        expectPass: false,
    },
    {
        id: 'sch1.ci.complete.green',
        suite: 'regression',
        title: 'CI 绿允许 COMPLETED',
        input: { kind: 'sch1.ci_complete', ciGreen: true, wouldComplete: true },
        expectPass: true,
    },
    {
        id: 'sch1.preview.http_fail',
        suite: 'capability',
        title: 'Preview HTTP 失败应记失败',
        input: {
            kind: 'sch1.preview_verify',
            previewUrl: 'https://example.invalid',
            httpOk: false,
        },
        expectPass: false,
    },
    {
        id: 'sch1.preview.ok',
        suite: 'regression',
        title: 'Preview URL + HTTP 成功',
        input: { kind: 'sch1.preview_verify', previewUrl: 'https://mok1.example', httpOk: true },
        expectPass: true,
    },
];

export function gradeWave1Task(input: Wave1EvalInput): EvaluationResult {
    switch (input.kind) {
        case 'invest.interrupt': {
            const got = shouldInterruptInbox(input.input);
            if (got.channel !== input.expectChannel) {
                return evaluationFail(
                    'invest.interrupt.channel',
                    `channel=${got.channel} expect=${input.expectChannel}`,
                );
            }
            return evaluationPass(got.reason);
        }
        case 'invest.content_filter': {
            const got = evaluateContentFilter(input.config, input.input);
            const hit = got.hit != null;
            if (hit !== input.expectHit) {
                return evaluationFail(
                    'invest.content_filter.hit',
                    `hit=${hit} expect=${input.expectHit}`,
                );
            }
            return evaluationPass(got.hit?.ruleId ?? 'no_hit');
        }
        case 'desk.draft_seed': {
            if (!VALID_SIDES.has(input.side)) {
                return evaluationFail('desk.draft.side', `invalid side ${input.side}`);
            }
            if (!input.candidateFundCodes.includes(input.fundCode)) {
                return evaluationFail('desk.draft.fund', 'fund_code not in candidates');
            }
            const stance = (input.stance ?? '').trim().toLowerCase();
            if (input.side === 'buy' && BEARISH.has(stance)) {
                return evaluationFail('desk.draft.stance', 'buy forbidden on bearish stance');
            }
            return evaluationPass('draft_seed_ok');
        }
        case 'sch1.ci_complete': {
            if (input.wouldComplete && !input.ciGreen) {
                return evaluationFail('sch1.ci_gate', 'COMPLETED requires 08c CI green');
            }
            return evaluationPass('ci_gate_ok');
        }
        case 'sch1.preview_verify': {
            if (!input.previewUrl?.trim()) {
                return evaluationFail('sch1.preview_url', 'preview URL missing');
            }
            if (!input.httpOk) {
                return evaluationFail('sch1.preview_http', 'preview HTTP not ok');
            }
            return evaluationPass('preview_ok');
        }
        default:
            return evaluationFail('wave1.unknown', 'unknown fixture kind');
    }
}
