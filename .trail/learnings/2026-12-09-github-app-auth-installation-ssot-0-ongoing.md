---
title: github/app-auth 扩展：installation 解析 SSOT 收敛（0.4.69）
author: Ongoing-z
date: 2026-12-09
branch: dev_00_32_00
id: l-a9f9bee6
scope: repo
status: active
src: agent
---

## Decided

P1+P2+P3 下沉完成：github/app-auth 新增 loadGithubAppConfigFromEnv / getOrCreateGithubAppAuth（缓存）/ resolveInstallationIdForRepo（hint 优先 + JWT GET /repos/{o}/{r}/installation，走 ghFetchWithRetry）/ getInstallationAccessToken(+ForRepo) / parseWebhookInstallationId；repo.createPullRequest 返回补 prNumber。cod1/rev1/doc1 的逐字复制 app-token.ts 改为薄壳（保留各自 env 形状与 PAT 兜底），sch1 github-install 保留 D1 fallback 改调 SDK，rev1 fetchDefaultBranchTipSha 改用 repo 原语。

## Tried and ruled out

vi.mock('framework_sdk_worker/github/client') 无法拦截 SDK dist 内部 import（vite externalize node_modules）——消费者测试一律 stub global fetch + 运行时 generateKeyPairSync 出真 PEM（勿落 PEM 字面量，gitleaks 会扫）。

## Watch out

- 发版顺序：framework_sdk_worker 0.4.69（含 cod-dispatch + app-auth 扩展）先合 master publish；cod1（0.4.69 pin）/sch1/rev1/doc1 随后。
- sch1 的 lockfile 测试本地红属已知（lock 0.4.66 待 CI bot 刷新）。
