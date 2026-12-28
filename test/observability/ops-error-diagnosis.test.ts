import { describe, expect, it } from 'vitest';
import {
    parseOpsErrorDiagnosisText,
    validateOpsErrorDiagnosis,
} from '../../src/observability/ops-error-diagnosis.js';

describe('validateOpsErrorDiagnosis', () => {
    it('接受 isBug=true 且带 suspectedFiles', () => {
        const got = validateOpsErrorDiagnosis({
            isBug: true,
            rootCause: '空指针',
            recommendation: '加守卫',
            suspectedFiles: ['src/index.ts'],
        });
        expect(got.ok).toBe(true);
        expect(got.diagnosis?.isBug).toBe(true);
    });

    it('isBug=true 缺文件则失败', () => {
        const got = validateOpsErrorDiagnosis({
            isBug: true,
            rootCause: 'x',
            recommendation: 'y',
            suspectedFiles: [],
        });
        expect(got.ok).toBe(false);
    });

    it('isBug=false 允许空 suspectedFiles', () => {
        const got = validateOpsErrorDiagnosis({
            isBug: false,
            rootCause: '平台瞬时',
            recommendation: '忽略',
        });
        expect(got.ok).toBe(true);
    });

    it('从围栏文本解析', () => {
        const got = parseOpsErrorDiagnosisText(
            '前言\n```json\n{"isBug":false,"rootCause":"n","recommendation":"skip"}\n```\n',
        );
        expect(got.ok).toBe(true);
        expect(got.diagnosis?.isBug).toBe(false);
    });
});
