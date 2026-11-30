import { describe, expect, it } from 'vitest';
import {
    acceptInbound,
    extractHttpUrls,
    InboundAcceptError,
    isInboundEnvelope,
    stripQuotedReplies,
    synthesizeAdminInbound,
} from '../../src/inbound/index.js';

describe('stripQuotedReplies', () => {
    it('removes > quoted lines', () => {
        const text = '请转写\n> 旧邮件\nhttps://youtu.be/abc';
        expect(stripQuotedReplies(text)).toBe('请转写\nhttps://youtu.be/abc');
    });
});

describe('extractHttpUrls', () => {
    it('extracts http(s) urls and dedupes', () => {
        const urls = extractHttpUrls({
            text: 'see https://youtu.be/abc and https://youtu.be/abc again',
            html: '<a href="https://www.youtube.com/watch?v=xyz">x</a>',
        });
        expect(urls).toContain('https://youtu.be/abc');
        expect(urls).toContain('https://www.youtube.com/watch?v=xyz');
        expect(urls.filter((u) => u.includes('youtu.be/abc'))).toHaveLength(1);
    });

    it('honors skipHosts', () => {
        const urls = extractHttpUrls({
            text: 'https://mailworld.uk/x https://youtu.be/abc',
            skipHosts: ['mailworld.uk'],
        });
        expect(urls).toEqual(['https://youtu.be/abc']);
    });
});

describe('synthesizeAdminInbound / acceptInbound', () => {
    it('builds and accepts admin envelope', () => {
        const env = synthesizeAdminInbound({
            url: 'https://youtu.be/abc',
            scene: 'dld2',
            emailTo: 'me@example.com',
        });
        expect(env.channel).toBe('admin');
        expect(env.urls).toEqual(['https://youtu.be/abc']);
        expect(isInboundEnvelope(env)).toBe(true);
        expect(acceptInbound(env).scene).toBe('dld2');
    });

    it('rejects invalid envelope', () => {
        expect(() => acceptInbound({ channel: 'email' })).toThrow(InboundAcceptError);
    });
});
