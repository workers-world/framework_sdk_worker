---
title: git/cod-dispatch：sch1↔cod1 派发分支契约 SSOT（0.4.68）
author: Ongoing-z
date: 2026-12-09
branch: dev_00_32_00
id: l-947a0c82
scope: repo
status: active
src: agent
---

## Decided

cod1 dev_ref_invalid 事故（sch1 fold/stack finding-fix 发 ref=workRef 源 head，cod1 当开发轨校验）后，新增 `git/cod-dispatch`（0.4.68）：resolveCodDispatchRefs / resolveCodWorkMode / resolveWorkPlan / assertDevTrackBase / assertCodPullRequestBase。sch1 cod1-client 与 cod1 执行面都引用这份，勿再在业务仓复写 workRef 语义。

## Watch out

- cod1/sch1 pin 已指 0.4.68，需本仓先合入 master 触发 ci-publish，两仓 CI 才能绿。
