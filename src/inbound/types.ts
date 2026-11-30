/**
 * 通用入站信封：通道适配器归一后的结构。
 * 放进 WorkerIoEnvelope.data，type = ww.inbound.received.v1。
 */

export const INBOUND_RECEIVED_TYPE = 'ww.inbound.received.v1' as const;

export type InboundChannel = 'email' | 'admin' | 'http' | 'im' | string;

export interface InboundAttachmentRef {
    filename: string;
    contentType?: string;
    /** 大附件只带 R2 引用，不内联字节 */
    r2Key?: string;
    sizeBytes?: number;
}

export interface InboundEnvelope {
    channel: InboundChannel;
    /** 场景 id，如 dld2 */
    scene?: string;
    from?: string;
    to?: string;
    subject?: string;
    text?: string;
    html?: string;
    /** 从正文/主题抽出的 http(s) URL */
    urls: string[];
    /** 幂等键（邮件 Message-ID 等） */
    messageId: string;
    replyTo?: string;
    receivedAt?: string;
    attachments?: InboundAttachmentRef[];
    /** 场景扩展字段 */
    meta?: Record<string, unknown>;
}

export function isInboundEnvelope(value: unknown): value is InboundEnvelope {
    if (value == null || typeof value !== 'object') {
        return false;
    }
    const v = value as Record<string, unknown>;
    return (
        typeof v.channel === 'string' &&
        typeof v.messageId === 'string' &&
        Array.isArray(v.urls) &&
        v.urls.every((u) => typeof u === 'string')
    );
}
