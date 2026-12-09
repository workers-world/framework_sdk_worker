import { describe, expect, it } from 'vitest';
import {
    assertCodPullRequestBase,
    assertDevTrackBase,
    resolveCodDispatchRefs,
    resolveWorkPlan,
} from '../../src/git/cod-dispatch.js';

const TRACK = 'dev_00_01_00';

describe('resolveCodDispatchRefs', () => {
    it('plain: ref is the dev candidate', () => {
        expect(resolveCodDispatchRefs({ ref: TRACK })).toEqual({
            devCandidate: TRACK,
            workRef: '',
        });
    });

    it('fold/stack: dev candidate comes from devRef, ref is the source head', () => {
        expect(
            resolveCodDispatchRefs({
                ref: 'cod1/cod_x-run_y',
                devRef: TRACK,
                workRef: 'cod1/cod_x-run_y',
            }),
        ).toEqual({ devCandidate: TRACK, workRef: 'cod1/cod_x-run_y' });
    });

    it('workRef mode without devRef falls back to ref for the dev candidate', () => {
        expect(resolveCodDispatchRefs({ ref: TRACK, workRef: 'cod1/w' })).toEqual({
            devCandidate: TRACK,
            workRef: 'cod1/w',
        });
    });
});

describe('resolveCodWorkMode / resolveWorkPlan', () => {
    it('plain task: PR base = dev track', () => {
        expect(
            resolveWorkPlan({ devRef: TRACK, autoCreatePR: true, headBranch: 'cod1/h' }),
        ).toEqual({
            baseRef: TRACK,
            checkoutRef: 'cod1/h',
            pushTarget: 'cod1/h',
            prBase: TRACK,
            prHead: 'cod1/h',
        });
        expect(
            resolveWorkPlan({ devRef: TRACK, autoCreatePR: false, headBranch: 'cod1/h' }).prBase,
        ).toBe(TRACK);
    });

    it('fold: work on source head, push back, no PR', () => {
        expect(
            resolveWorkPlan({
                devRef: TRACK,
                workRef: 'cod1/src-head',
                autoCreatePR: false,
                headBranch: 'cod1/h',
            }),
        ).toEqual({
            baseRef: 'cod1/src-head',
            checkoutRef: 'cod1/src-head',
            pushTarget: 'cod1/src-head',
            prBase: null,
            prHead: null,
        });
    });

    it('stack: new branch from source head, PR base = source head', () => {
        expect(
            resolveWorkPlan({
                devRef: TRACK,
                workRef: 'cod1/src-head',
                autoCreatePR: true,
                headBranch: 'cod1/h',
            }),
        ).toEqual({
            baseRef: 'cod1/src-head',
            checkoutRef: 'cod1/h',
            pushTarget: 'cod1/h',
            prBase: 'cod1/src-head',
            prHead: 'cod1/h',
        });
    });
});

describe('assertDevTrackBase', () => {
    it('rejects forbidden and mismatched bases', () => {
        expect(assertDevTrackBase('master', TRACK)).toEqual({
            ok: false,
            reason: 'base_forbidden:master',
        });
        expect(assertDevTrackBase('dev_00_02_00', TRACK)).toEqual({
            ok: false,
            reason: 'base_not_dev:got=dev_00_02_00:want=dev_00_01_00',
        });
        expect(assertDevTrackBase(TRACK, TRACK)).toEqual({ ok: true });
    });
});

describe('assertCodPullRequestBase', () => {
    it('allows source head base only when it matches workRef (stack)', () => {
        expect(
            assertCodPullRequestBase({
                base: 'cod1/src-head',
                devRef: TRACK,
                workRef: 'cod1/src-head',
            }),
        ).toEqual({ ok: true });
    });

    it('rejects non-dev base without workRef match', () => {
        expect(assertCodPullRequestBase({ base: 'cod1/src-head', devRef: TRACK })).toEqual({
            ok: false,
            reason: 'base_not_dev:got=cod1/src-head:want=dev_00_01_00',
        });
    });

    it('rejects forbidden base even in stack mode', () => {
        expect(
            assertCodPullRequestBase({ base: 'master', devRef: TRACK, workRef: 'master' }),
        ).toEqual({ ok: false, reason: 'base_forbidden:master' });
    });
});
