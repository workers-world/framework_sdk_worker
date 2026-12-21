import { describe, expect, it } from 'vitest';
import {
    escapeLike,
    isLikePatternTooComplexError,
    LIKE_CONTAINS_MAX_BYTES,
    likeContainsPattern,
} from '../../src/d1/escape-like.js';

describe('escapeLike', () => {
    it('escapes backslash percent underscore', () => {
        expect(escapeLike('100%')).toBe('100\\%');
        expect(escapeLike('a_b')).toBe('a\\_b');
        expect(escapeLike('c\\d')).toBe('c\\\\d');
        expect(escapeLike('normal')).toBe('normal');
    });
});

describe('likeContainsPattern', () => {
    const utf8Len = (s: string) => new TextEncoder().encode(s).byteLength;

    it('wraps short ASCII with percent', () => {
        expect(likeContainsPattern('gpu')).toBe('%gpu%');
        expect(utf8Len(likeContainsPattern('gpu'))).toBeLessThanOrEqual(LIKE_CONTAINS_MAX_BYTES);
    });

    it('escapes specials then wraps', () => {
        expect(likeContainsPattern('100%')).toBe('%100\\%%');
    });

    it('caps UTF-8 Chinese keyword under maxBytes', () => {
        const longZh = '显卡广告'.repeat(40);
        const pattern = likeContainsPattern(longZh);
        expect(pattern.startsWith('%')).toBe(true);
        expect(pattern.endsWith('%')).toBe(true);
        expect(utf8Len(pattern)).toBeLessThanOrEqual(LIKE_CONTAINS_MAX_BYTES);
        expect(pattern.length).toBeLessThan(longZh.length + 2);
    });

    it('caps long ASCII under maxBytes', () => {
        const long = 'a'.repeat(200);
        const pattern = likeContainsPattern(long);
        expect(utf8Len(pattern)).toBeLessThanOrEqual(LIKE_CONTAINS_MAX_BYTES);
        expect(pattern).toBe(`%${'a'.repeat(LIKE_CONTAINS_MAX_BYTES - 2)}%`);
    });

    it('accounts for escape expansion when capping', () => {
        // each '%' becomes '\%' (2 chars); with surrounding % the budget shrinks fast
        const pattern = likeContainsPattern('%'.repeat(40), 20);
        expect(utf8Len(pattern)).toBeLessThanOrEqual(20);
        expect(pattern).toMatch(/^%(\\%)*%$/);
    });

    it('empty / whitespace yields %%', () => {
        expect(likeContainsPattern('')).toBe('%%');
        expect(likeContainsPattern('   ')).toBe('%%');
    });
});

describe('isLikePatternTooComplexError', () => {
    it('detects D1 message', () => {
        expect(
            isLikePatternTooComplexError(
                new Error('LIKE or GLOB pattern too complex: SQLITE_ERROR'),
            ),
        ).toBe(true);
        expect(isLikePatternTooComplexError(new Error('no such table'))).toBe(false);
    });
});
