import { type InboundEnvelope, isInboundEnvelope } from './types.js';

export class InboundAcceptError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
        super(message);
        this.name = 'InboundAcceptError';
        this.code = code;
    }
}

/** 场景侧校验信封；不跑业务 */
export function acceptInbound(value: unknown): InboundEnvelope {
    if (!isInboundEnvelope(value)) {
        throw new InboundAcceptError('invalid_envelope', 'InboundEnvelope shape invalid');
    }
    if (!value.messageId.trim()) {
        throw new InboundAcceptError('missing_message_id', 'messageId required');
    }
    return value;
}
