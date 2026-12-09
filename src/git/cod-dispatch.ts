/**
 * sch1→cod1 coding 派发契约（SSOT）。
 *
 * 两端（sch1 派发面 / cod1 执行面）共用同一份语义，勿在业务仓各自复写：
 * - `resolveCodDispatchRefs`：请求里 `ref` / `devRef` / `workRef` 的解析规则；
 * - `resolveCodWorkMode` + `resolveWorkPlan`：plain / fold / stack 三种工作方式；
 * - `assertCodPullRequestBase`：PR base 校验（stack 允许 base=源 head）。
 *
 * 语义来源（sch1 finding-fix prompt）：
 * - fold（autoCreatePR=false）：修复直接 push 回源 head 分支，不开 PR；
 * - stack（autoCreatePR=true）：从源 head 起新栈分支，PR base=源 head 分支；
 * - plain：在开发轨上开独立 PR，base=devRef。
 */
import { FORBIDDEN_RELEASE_BASES, isForbiddenPushTarget } from './dev-track.js';

export type CodWorkMode = 'plain' | 'fold' | 'stack';

/** sch1→cod1 create 请求里与分支相关的字段（cod1 `CreateAgentRequest` 子集）。 */
export interface CodDispatchRefsInput {
    /** plain = 策略开发轨；fold/stack = 源 head 分支 */
    ref?: string | null;
    /** fold/stack 派发时的策略开发轨 */
    devRef?: string | null;
    /** 源 head 分支（fold/stack）；plain 为空 */
    workRef?: string | null;
}

export interface CodDispatchRefs {
    /** 交由开发轨校验的候选 ref（cod1 resolveDevRef 的 explicitRef） */
    devCandidate?: string;
    /** 归一化后的 workRef（空串 = plain） */
    workRef: string;
}

/**
 * workRef 模式下 `ref` 承载的是源 head（非开发轨形状），策略轨单独走 `devRef`；
 * plain 模式 `ref` 即策略轨。两端解析必须一致，否则 cod1 会把 workRef 当开发轨校验。
 */
export function resolveCodDispatchRefs(input: CodDispatchRefsInput): CodDispatchRefs {
    const workRef = input.workRef?.trim() ?? '';
    const devCandidate =
        (workRef ? input.devRef?.trim() : undefined) || input.ref?.trim() || undefined;
    return { devCandidate, workRef };
}

export function resolveCodWorkMode(input: {
    workRef?: string | null;
    autoCreatePR: boolean;
}): CodWorkMode {
    if (!input.workRef?.trim()) {
        return 'plain';
    }
    return input.autoCreatePR ? 'stack' : 'fold';
}

export interface CodWorkPlan {
    /** fetch / checkout 的起点 ref：stack/fold 为源 head，plain 为开发轨 */
    baseRef: string;
    /** checkout 的本地分支：fold 直接工作在源分支；stack/plain 用 headBranch */
    checkoutRef: string;
    /** git push 的目标分支 */
    pushTarget: string;
    /** 开 PR 的 base；null = 不开 PR */
    prBase: string | null;
    /** 开 PR 的 head；null = 不开 PR */
    prHead: string | null;
}

/**
 * 由派发参数推导 sandbox 的 clone/checkout/push/PR 计划。
 * 输入假定已通过校验：devRef 为合法开发轨，workRef 非 forbidden push target。
 */
export function resolveWorkPlan(options: {
    devRef: string;
    workRef?: string | null;
    autoCreatePR: boolean;
    headBranch: string;
}): CodWorkPlan {
    const devRef = options.devRef.trim();
    const workRef = options.workRef?.trim() ?? '';
    const mode = resolveCodWorkMode({ workRef, autoCreatePR: options.autoCreatePR });
    if (mode === 'plain') {
        return {
            baseRef: devRef,
            checkoutRef: options.headBranch,
            pushTarget: options.headBranch,
            prBase: devRef,
            prHead: options.headBranch,
        };
    }
    if (mode === 'stack') {
        return {
            baseRef: workRef,
            checkoutRef: options.headBranch,
            pushTarget: options.headBranch,
            prBase: workRef,
            prHead: options.headBranch,
        };
    }
    return {
        baseRef: workRef,
        checkoutRef: workRef,
        pushTarget: workRef,
        prBase: null,
        prHead: null,
    };
}

export function assertDevTrackBase(
    base: string,
    devRef: string,
): { ok: true } | { ok: false; reason: string } {
    const b = base.trim();
    const track = devRef.trim();
    if (!track) {
        return { ok: false, reason: 'dev_ref_empty' };
    }
    if (FORBIDDEN_RELEASE_BASES.has(b.toLowerCase())) {
        return { ok: false, reason: `base_forbidden:${b}` };
    }
    if (b !== track) {
        return { ok: false, reason: `base_not_dev:got=${b}:want=${track}` };
    }
    return { ok: true };
}

/**
 * PR base 校验：stack_on_source（base = workRef 源 head）允许非开发轨，
 * 其余（plain）必须严格等于开发轨。head 的 forbidden 校验由调用方另行处理。
 */
export function assertCodPullRequestBase(input: {
    base: string;
    devRef: string;
    workRef?: string | null;
}): { ok: true } | { ok: false; reason: string } {
    const workRef = input.workRef?.trim() ?? '';
    if (workRef && input.base.trim() === workRef) {
        return isForbiddenPushTarget(input.base, input.devRef)
            ? { ok: false, reason: `base_forbidden:${input.base}` }
            : { ok: true };
    }
    return assertDevTrackBase(input.base, input.devRef);
}
