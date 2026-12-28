---
title: Upsert SHA probes must not use Contents GET 404
author: Ongoing-z
date: 2026-12-28
branch: dev_00_34_00
id: l-f6a31dcf
scope: repo
status: active
src: agent
touches:
  - src/github/client.ts
  - src/github/repo.ts
  - test/github/client-extra.test.ts
  - test/github/client.test.ts
  - test/github/repo.test.ts
---

## Decided
- `upsertRepoFile` 与 `uploadIssueAttachment` 的 Contents 回退，在 PUT 前用 GraphQL `repository.object(expression: "ref:path")` 取 blob `oid`。缺文件时 HTTP 200、`object: null`，不再打 Contents GET 404。
- 这次只探 sha，不读文件内容，所以用 GraphQL，而不是再走一套 git trees。
- 只把 `object: null` 当成缺失。`repository: null`、GraphQL errors、非 Blob、传输失败一律探测失败：`upsertRepoFile` 返回 false，附件回退返回 null，禁止盲 PUT。

## Tried and ruled out
- 继续 `repos.getContent`：文件不存在时 404，Cloudflare Observability 会记 error span。
- 全仓把 GitHub 查询改成 GraphQL：这次只修 upsert 探 sha 公共路径。
- 把 dly2 已落地的 git trees 探测再换成 GraphQL：那边读的是可选配置内容，场景不同。

## Watch out
- GraphQL 查询走 POST，但是幂等读，探测用 `ghFetchWithRetry(..., { retryWrite: true })`，否则 429/5xx 不会像原先 Octokit GET 那样退避。
- `expression` 依赖 `ref:path`；path 会去掉前导 `/`。
- 消费仓升 SDK pin 后才会吃到这次行为；doc1 仍有一份本地 getContent-before-upsert，等 SDK 发出后再复用 `probeRepoFileSha`。

In the code:
- `src/github/repo-file-sha.ts` `probeRepoFileSha`
- `src/github/repo.ts` `upsertRepoFile`
- `src/github/client.ts` `uploadIssueAttachment`
