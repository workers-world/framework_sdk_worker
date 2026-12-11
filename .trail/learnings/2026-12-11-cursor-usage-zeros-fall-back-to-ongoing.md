---
title: Cursor usage zeros fall back to totalUsage
author: Ongoing-z
date: 2026-12-11
branch: dev_00_33_00
id: l-69435261
scope: repo
status: active
src: agent
touches:
  - package.json
  - src/cursor/cloud-agent.ts
  - test/cursor/cloud-agent.test.ts
---

## Decided
`fetchCursorAgentUsage` 匹配到 runs[].id 但 usage 全 0 / 缺 usage 时回退 totalUsage，because 官方允许尚未入账的 run 报 0，且带 runId 时 totalUsage 仍覆盖该 run 窗口。

## Tried and ruled out
只认 runs[] 匹配结果：会把延迟入账的 0 当成无用量，列表 Token 长期空。

## Watch out
未知 runId 仍是 404；两边都 0 才返回 undefined，调用方须 poll。
