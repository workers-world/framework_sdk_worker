---
title: Classic tail TraceItem has no invocationId; TailStream is not production yet
author: Ongoing-z
date: 2026-12-28
branch: dev_00_34_00
id: l-18a51010
scope: repo
status: active
src: agent
touches:
  - src/intake/builders.ts
  - src/intake/hop-meta.ts
  - src/intake/payload-envelope.ts
  - test/intake/builders.test.ts
  - test/intake/hop-meta.test.ts
---

## Decided
Intake Workers trace hop from classic `tail()` must use fields the TraceItem actually has: fetch `cf-ray`, plus `durableObjectId` / `eventTimestamp` / `entrypoint` for non-fetch. Do not look up top-level `requestId` / `invocationId` / `rayId`. Do not copy `cf-ray` into `requestId`.

## Tried and ruled out
- Switching tal1 to `tailStream()` / `experimental.streamingTailConsumers` to get `invocationId`: types expose it, but production streaming tail is still experimental and public Tail docs only cover classic `tail()`.
- Treating the old note “TraceItem 无 requestId/invocationId（平台字段未暴露）” as a platform gap on every event: the IDs live on Workers Logs `$metadata`, not on classic TraceItem.

## Watch out
DO / cron / queue invocations have no `cf-ray`. TailStream GA or Observability `telemetry/query` is needed for a real `invocationId`. SDK `payloadHasHopPointer` now treats `cfRay` as a hop; ray and requestId stay separate filter keys.

In the code: tal1 `resolveTailHop`; SDK `buildObservabilityRefBlock` / `payloadHasHopPointer`.
