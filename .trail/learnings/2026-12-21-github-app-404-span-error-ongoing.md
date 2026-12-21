---
title: GitHub App 未安装仓要负缓存，不能靠把 404 span 改成非 error
author: Ongoing-z
date: 2026-12-21
branch: dev_00_33_00
id: l-ba247ee3
scope: repo
status: active
src: agent
touches:
  - package.json
  - src/github/app-auth.ts
  - test/github/app-auth.test.ts
---

## Decided
- `resolveInstallationIdForRepo` 对 `GET /repos/{owner}/{repo}/installation` 的 404 做进程内负缓存（TTL 6h）。Cloudflare Observability 会把出站非 2xx 自动标成 error span；业务把 404 映射成 `github_app_not_installed_on_repo` 并不能消掉这条 span，只有不再发请求才不记账。
- 成功查到 installation 或 webhook hint 时清掉该仓负缓存，避免 App 刚装上仍被挡 6 小时。
- `resetGithubAppAuthCacheForTests` 同时清 token / 未安装负缓存，避免用例互相污染。

## Tried and ruled out
- 试图把 installation 404 的 fetch span 改成非 error：平台自动 instrumentation，压不住。
- 只靠 sch1 跳过未安装仓：其它 Worker 仍会各自打 GitHub，SDK 才是 installation 解析 SSOT。

## Watch out
- 进程内缓存随 isolate 回收失效。cron 类 Worker（如 sch1）还要自己做持久负缓存，否则每 5 分钟仍会打一次 GitHub。
- 消费者测试继续 stub global fetch + 运行时生成 PEM，勿 mock SDK dist 内部 client。

In the code:
- `src/github/app-auth.ts` `NOT_INSTALLED_CACHE` / `GITHUB_APP_NOT_INSTALLED_TTL_MS`
- `test/github/app-auth.test.ts` second lookup skips fetch
