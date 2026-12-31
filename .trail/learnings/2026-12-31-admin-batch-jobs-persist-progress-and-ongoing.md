---
title: Admin batch jobs persist progress and resume by id
author: Ongoing-z
date: 2026-12-31
branch: dev_00_35_00
id: l-9ba24c77
scope: repo
status: active
src: agent
touches:
  - README.md
  - package.json
  - tsup.config.ts
---

## Decided
- Admin 批量任务契约进 `framework_sdk_worker/admin-batch-job`：任务 JSON、注入 get/put、跳过已处理 id、按条 `step.do`、默认约 2 分钟无进度视为中断。Workflow 类仍由各 Worker 自己 export，SDK 不放运行中的 Workflow。
- 上海墙钟 `YYYY-MM-DD HH:mm:ss` 按 +08:00 解析，避免 Workers UTC 下把进度时间当成 UTC。

## Tried and ruled out
- 把 Workflow 类放进 SDK：Cloudflare 要求各类 Worker 自己 `export` 并在 wrangler `[exports]` 声明。
- 继续加长 `waitUntil`：响应发出后最多再跑 30 秒，130 条串行批准会再被掐断。

## Watch out
In the code: `runAdminBatchJobSteps` 在 step 成功但落盘失败时用 step 返回值补写 items。`isAdminBatchJobStale` 只对 `status === running` 生效。
