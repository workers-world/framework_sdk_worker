---
title: Retry executor must not import provider-error builtins
author: Ongoing-z
date: 2026-12-31
branch: dev_00_35_00
id: l-82f061d3
scope: repo
status: active
src: agent
touches:
  - src/resilience/retry.ts
  - src/r2/retry.ts
  - src/r2/provider-error-classifier.ts
---

## Decided
`framework_sdk_worker/resilience/retry` 只依赖 registry/normalize/circuit-breaker，不侧载 `install-builtins`。R2/GitHub/fund 客户端改走 `withRetry` 后，若 retry 再 import builtins，会经 `r2/provider-error-classifier` → `r2/retry` 形成环。

## Tried and ruled out
在 `retry.ts` 里 `import './provider-error/install-builtins.js'`：R2 重试入口会把 classifier 拉回来。

## Watch out
消费仓在 SDK 发到 npm 之前不要 pin 新 API；本波只推 `framework_sdk_worker`。GitHub/R2/基金金丝雀保持原次数与 cap，只加 full jitter。

In the code: `src/resilience/retry.ts`, `src/r2/retry.ts`, `src/r2/provider-error-classifier.ts`
