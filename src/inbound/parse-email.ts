/**
 * 入站 MIME → 结构化字段（PostalMime）。
 * 调用方须先把 message.raw 读成 ArrayBuffer（流只能读一次）。
 */

import PostalMime from 'postal-mime';
import { extractHttpUrls } from './extract-http-urls.js';
import { stripQuotedReplies } from './strip-quoted-replies.js';
import type { InboundEnvelope } from './types.js';

export interface ParsedEmailFields {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
    messageId: string;
    receivedAt?: string;
}

export interface ParseEmailMessageLike {
    from: string;
    to: string;
    headers: Headers;
}

function parseEmailDateHeader(raw: string | undefined): Date | undefined {
    if (!raw?.trim()) {
        return undefined;
    }
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * 解析 MIME buffer。可选抽 URL（默认抽，并去掉引用行后再扫 text）。
 */
export async function parseEmailToFields(
    message: ParseEmailMessageLike,
    rawBuffer: ArrayBuffer,
): Promise<ParsedEmailFields> {
    const parsed = await PostalMime.parse(rawBuffer);
    const subject =
        parsed.subject?.trim() || message.headers.get('subject')?.trim() || '(no subject)';
    const messageId =
        message.headers.get('message-id')?.trim() || `${message.from}-${subject}-${Date.now()}`;
    const dateHeader =
        message.headers.get('date')?.trim() ||
        (typeof parsed.date === 'string' ? parsed.date.trim() : undefined);
    const parsedDate = parseEmailDateHeader(dateHeader);
    return {
        from: message.from,
        to: message.to,
        subject,
        text: parsed.text?.trim() || '',
        html: parsed.html?.trim() || '',
        messageId,
        ...(parsedDate ? { receivedAt: parsedDate.toISOString() } : {}),
    };
}

export async function parseEmailToEnvelope(
    message: ParseEmailMessageLike,
    rawBuffer: ArrayBuffer,
    options?: {
        scene?: string;
        extractUrls?: boolean;
        skipHosts?: Iterable<string>;
    },
): Promise<InboundEnvelope> {
    const fields = await parseEmailToFields(message, rawBuffer);
    const textForUrls = stripQuotedReplies(fields.text);
    const extract = options?.extractUrls !== false;
    const urls = extract
        ? extractHttpUrls({
              text: `${fields.subject}\n${textForUrls}`,
              html: fields.html,
              skipHosts: options?.skipHosts,
          })
        : [];
    return {
        channel: 'email',
        ...(options?.scene ? { scene: options.scene } : {}),
        from: fields.from,
        to: fields.to,
        subject: fields.subject,
        text: fields.text,
        html: fields.html,
        urls,
        messageId: fields.messageId,
        replyTo: fields.from,
        ...(fields.receivedAt ? { receivedAt: fields.receivedAt } : {}),
    };
}

/** Admin / HTTP 合成入站信封（不经 MIME） */
export function synthesizeAdminInbound(params: {
    url: string;
    scene?: string;
    emailTo?: string;
    from?: string;
    messageId?: string;
    meta?: Record<string, unknown>;
}): InboundEnvelope {
    const url = params.url.trim();
    return {
        channel: 'admin',
        ...(params.scene ? { scene: params.scene } : {}),
        from: params.from ?? 'admin',
        ...(params.emailTo ? { to: params.emailTo, replyTo: params.emailTo } : {}),
        subject: 'admin ingest',
        text: url,
        urls: url ? [url] : [],
        messageId: params.messageId ?? `admin-${crypto.randomUUID()}`,
        ...(params.meta ? { meta: params.meta } : {}),
    };
}
