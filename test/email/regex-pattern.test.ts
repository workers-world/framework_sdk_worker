import { describe, expect, it } from 'vitest';
import {
    assertSafeRegexPattern,
    compileEmailPattern,
    tryCompileEmailPattern,
} from '../../src/email/regex-pattern.js';

describe('compileEmailPattern', () => {
    it('compiles plain regex', () => {
        const re = compileEmailPattern('^invest@');
        expect(re.test('invest@example.com')).toBe(true);
        expect(re.test('digest@example.com')).toBe(false);
    });

    it('strips (?i) prefix and applies case-insensitive flag', () => {
        const re = compileEmailPattern('(?i)^INVEST@');
        expect(re.test('invest@example.com')).toBe(true);
        expect(re.test('Invest@example.com')).toBe(true);
    });

    it('trims whitespace before compiling', () => {
        const re = compileEmailPattern('  ^foo  ');
        expect(re.test('foobar')).toBe(true);
    });

    it('throws SyntaxError for empty pattern', () => {
        expect(() => compileEmailPattern('')).toThrow(SyntaxError);
        expect(() => compileEmailPattern('(?i)')).toThrow(SyntaxError);
        expect(() => compileEmailPattern('   ')).toThrow(SyntaxError);
    });

    it('adds u for non-ASCII literals so Chinese substrings match', () => {
        const re = compileEmailPattern('投资');
        expect(re.flags).toContain('u');
        expect(re.test('今日投资新闻')).toBe(true);
        expect(re.test('今日Inv新闻')).toBe(false);
    });

    it('adds u for \\p{ so valid Unicode properties compile', () => {
        const re = compileEmailPattern('\\p{Script=Han}+');
        expect(re.flags).toContain('u');
        expect(re.test('投资')).toBe(true);
        expect(re.test('ABC')).toBe(false);
    });

    it('documents that \\b never matches around CJK (even with u)', () => {
        // JS \b 只认 ASCII \w；加 u 也不救。Admin / 文档应引导 ^ 或裸子串。
        const re = compileEmailPattern('\\b投资\\b');
        expect(re.flags).toContain('u');
        expect(re.test('投资')).toBe(false);
        expect(re.test('今日投资')).toBe(false);
        expect(compileEmailPattern('\\bHello\\b').test('Hello')).toBe(true);
    });
});

describe('tryCompileEmailPattern', () => {
    it('returns compiled regex on valid pattern', () => {
        const re = tryCompileEmailPattern('^test@', 'fromPattern');
        expect(re.test('test@mail.com')).toBe(true);
    });

    it('throws descriptive error on invalid pattern', () => {
        expect(() => tryCompileEmailPattern('[', 'subjectPattern')).toThrow(
            'subjectPattern 正则无效或存在回溯风险: [',
        );
    });
});

describe('assertSafeRegexPattern (ReDoS guard)', () => {
    it('accepts ordinary bounded patterns', () => {
        expect(() => assertSafeRegexPattern('^invest-[0-9]{6}@example\\.com$')).not.toThrow();
    });

    it('rejects nested quantifiers', () => {
        expect(() => assertSafeRegexPattern('(a+)+')).toThrow(/nested quantifier/);
        expect(() => assertSafeRegexPattern('(\\w*)*')).toThrow(/nested quantifier/);
        expect(() => assertSafeRegexPattern('(a+){2,}')).toThrow(/nested quantifier/);
    });

    it('rejects overlong patterns', () => {
        expect(() => assertSafeRegexPattern(`a${'a?'.repeat(400)}`)).toThrow(/too long/);
    });
});
