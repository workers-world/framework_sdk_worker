---
title: email-rule 中文 subjectPattern：RFC2047 拆词与 JS \b
author: Ongoing-z
date: 2026-12-14
branch: dev_00_33_00
id: l-7510e567
scope: repo
status: active
src: agent
touches:
  - package.json
  - src/email/decode-mime-header.ts
  - src/email/regex-pattern.ts
  - test/email/decode-mime-header.test.ts
  - test/email/regex-pattern.test.ts
---

## Decided
入站 match 用 probe+decodeMimeHeader（framework_sdk_worker/src/email/decode-mime-header.ts），不用 PostalMime。长中文 Subject 拆成多段 encoded-word 时，相邻词空白须按 RFC 2047 删除再拼接。JS `\b` 只认 ASCII `\w`；compileEmailPattern 对非 ASCII 加 `u` 仍不救 `\b`。

## Tried and ruled out
指望 RegExp `u` 修好 `\b` 对 CJK。

## Watch out
生产先发 SDK 再 bump email-rule；invest-rss 共用 decodeMimeHeader。
