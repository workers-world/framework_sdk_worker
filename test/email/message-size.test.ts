import { describe, expect, it } from 'vitest';
import {
    EMAIL_MESSAGE_SIZE_OVERHEAD_BYTES,
    estimateBase64Length,
    estimateEmailMessageBytes,
    estimateMimeTextBytes,
    parseEmailMaxMessageBytes,
    utf8ByteLength,
} from '../../src/email/message-size.js';

describe('email/message-size', () => {
    it('estimateEmailMessageBytes 正文按 MIME base64 膨胀，附件按已编码长度', () => {
        const body = 'hello';
        const attachments = [{ contentBase64: 'abcd' }];
        const total = estimateEmailMessageBytes(body, undefined, attachments);
        expect(total).toBe(EMAIL_MESSAGE_SIZE_OVERHEAD_BYTES + estimateMimeTextBytes(body) + 4);
        expect(estimateMimeTextBytes(body)).toBe(estimateBase64Length(utf8ByteLength(body)));
        expect(estimateMimeTextBytes(body)).toBeGreaterThan(utf8ByteLength(body));
    });

    it('estimateEmailMessageBytes HTML 同样按 MIME 膨胀，避免平台 email too large', () => {
        const html = '<p>digest</p>';
        const utf8 = utf8ByteLength(html);
        const total = estimateEmailMessageBytes(undefined, html);
        expect(total).toBe(EMAIL_MESSAGE_SIZE_OVERHEAD_BYTES + estimateMimeTextBytes(html));
        expect(total).toBeGreaterThan(EMAIL_MESSAGE_SIZE_OVERHEAD_BYTES + utf8);
    });

    it('parseEmailMaxMessageBytes 解析 env', () => {
        expect(parseEmailMaxMessageBytes('1048576', 25)).toBe(1048576);
        expect(parseEmailMaxMessageBytes('', 25)).toBe(25);
        expect(parseEmailMaxMessageBytes('bad', 25)).toBe(25);
    });
});
