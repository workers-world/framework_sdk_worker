---
title: SDK workflow 增加 run-outcome 失败闸（WorkflowRunGate/throwIfWorkflowRunFailed）
author: Ongoing-z
date: 2026-12-13
branch: dev_00_32_00
id: l-1d4be5c7
scope: repo
status: active
src: agent
---

## Decided

业务 Worker 曾各自处理"步骤业务失败后实例仍 Complete"的问题（dly3 首例）。SDK `framework_sdk_worker/workflow/run-outcome.ts` 提供统一能力：`WorkflowRunGate`（track/mark/finalize）与 `throwIfWorkflowRunFailed(failures, context)`，run 末尾有失败即 throw → 实例 errored。

## Watch out

- durable 原则是契约核心：track 喂 step.do 返回信封（replay 安全），mark 只能在 run 主体（step 外）基于 durable 数据调用；step 体内记账会在 wake replay 时丢失。
- finalize 错误串截断列前 5 条 + 总数，防 64+ 失败刷爆错误串。
