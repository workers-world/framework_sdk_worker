---
title: Cursor archive POST 400 is already archived skip
author: Ongoing-z
date: 2026-12-22
branch: dev_00_33_00
id: l-951922c5
scope: repo
status: active
src: agent
touches:
  - src/cursor/cloud-agent.ts
  - test/cursor/cloud-agent.test.ts
---

## Decided
- `archiveCursorAgent` 在 GET 非 ARCHIVED 后若 POST `/agents/{id}/archive` 返回 400，视为 `already_archived` 成功跳过。Cursor 对已清理或不可再归档的 agent 常回 400；再当 error 会打 Observability error span，并让调用方误标归档失败。
## Tried and ruled out
- 把所有非 2xx 都当失败并重试：400 不可重试，只会放大噪声。
## Watch out
- 404 仍是 `not_found`；429/5xx 仍可重试。真正的非法 id 若也回 400，会被当成 skip，这是为消噪接受的权衡。

In the code:
- `src/cursor/cloud-agent.ts` `archiveCursorAgent`
- `test/cursor/cloud-agent.test.ts` maps archive POST 400 as already_archived skip
