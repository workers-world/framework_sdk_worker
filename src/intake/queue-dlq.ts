/**
 * 职责：Queue DLQ 消费后写入 sch1 intake（kind ops.dlq）。
 * 上游：各 Worker queue() 在 batch.queue 以 -dlq 结尾时调用。
 * 下游：intakePublish。
 * 不变量：缺 SVC_SCH1 / token 时 ack 并打日志，不把死信再打回源队列。
 */

import { INTAKE_KIND_OPS_DLQ } from './kinds.js';
import { intakePublish } from './publish.js';
import type { IntakeEnv } from './submit.js';
import type { IntakeEvent } from './types.js';

export function isDeadLetterQueueName(queue: string): boolean {
    return queue.trim().endsWith('-dlq');
}

export async function publishQueueDlqIntake(
    env: IntakeEnv,
    input: {
        worker: string;
        queue: string;
        body: unknown;
        attempts?: number;
    },
): Promise<void> {
    const event: IntakeEvent = {
        schemaVersion: 1,
        kind: INTAKE_KIND_OPS_DLQ,
        dedupKey: `ops.dlq:${input.worker}:${input.queue}:${hashBody(input.body)}`,
        source: { producer: input.worker, worker: input.worker },
        title: `[dlq] ${input.queue}`.slice(0, 120),
        summary: `Queue ${input.queue} 重试耗尽进入 DLQ`,
        severity: 'error',
        occurredAt: new Date().toISOString(),
        payload: {
            queue: input.queue,
            attempts: input.attempts ?? null,
            bodyPreview: previewBody(input.body),
        },
    };
    try {
        await intakePublish(env, event);
    } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.warn(
            `ops.dlq intake failed worker=${input.worker} queue=${input.queue} error=${msg}`,
        );
    }
}

function previewBody(body: unknown): string {
    try {
        const raw = typeof body === 'string' ? body : JSON.stringify(body);
        return raw.slice(0, 500);
    } catch {
        return '[unserializable]';
    }
}

function hashBody(body: unknown): string {
    const preview = previewBody(body);
    let h = 0;
    for (let i = 0; i < preview.length; i += 1) {
        h = (h * 31 + preview.charCodeAt(i)) | 0;
    }
    return String(h);
}
