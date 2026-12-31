# framework_sdk_worker

Cloudflare Worker 公共基座 SDK（npm 包 `@workers-world/framework_sdk_worker`，GitHub Packages 发布）。

- 生产接入：各 Worker package.json 使用 npm alias——`"framework_sdk_worker": "npm:@workers-world/framework_sdk_worker@<version>"`；升级统一走根目录 `./bump-sdk-consumers.sh <version>`。
- 本地联调：`file:../framework_sdk_worker` 形式（CI 的 `worker-verify` 会把 GitHub Packages 物化到同路径，两种形态代码一致）。
- SDK 改源码后需重新 `npm run build`（`file:` 场景无 `prepare` 钩子，Worker 侧 `npm install` 前确保 `dist/` 已存在；`scripts/ensure-dist.mjs` 提供补偿构建）。

## 运行时要求

- **compatibility_date ≥ 2024-09-23**（建议跟随 org 规范最新值）：SDK 使用 `AbortSignal.timeout`（notify / audit-log / id-generator / ai / mcp 各 client 均依赖）。
- **`framework_sdk_worker/time` 另需 Temporal**：`compatibility_date ≥ 2026-12-01`，或更早日期加 `compatibility_flags = ["temporal"]`。内核是 `zoned*(date, timeZone)`（IANA 必传）；`shanghai*` 为 `TZ_SHANGHAI` 薄包装。
- Secrets 通过 `SecretLike`（string 或 Secrets Store binding）统一解析，禁用 `process.env`。
- Hono 为 peer dependency（^4），消费方自带。

## 可靠性假设（重要）

- **KV 去重（`framework_sdk_worker/kv`）是 best-effort 防重**：Workers KV 最终一致（跨 POP 最长 ~60s），`claimSendSlot` 的 get→put 非原子。消除绝大多数重复发送，但不构成强互斥；强一致占位请用 D1 唯一约束或 Durable Object。
- **熔断（`framework_sdk_worker/resilience/circuit-breaker`）**：KV 版读改写非原子、读有秒级陈旧窗口，同为 best-effort；内存版阈值按 isolate 独立计数。
- 各 client（notify / audit-log / id-generator / ai）对上游异常一律返回 `{ok:false, error}`，不抛裸异常；分页接口有页数上限。

## 重试与熔断（`resilience/retry` + `circuit-breaker`）

通用骨架在 SDK；业务只声明幂等与错误分类。不要引入 cockatiel / opossum 等进程内库——它们不知道 Queue `delaySeconds`、Workflow retries、isolate 无共享内存。

分层（全链路只允许**一层**自动重试，避免 3×3×3 放大）：

1. **平台层**：DO 运行时 `.retryable` 自动重试、Queue `max_retries`、Workflow `step.do` retries —— 应用层不要再包一层。
2. **SDK 客户端层**：距依赖最近。`withRetry` 做请求内短退避。
3. **编排层**：秒级以上走 Queue `delaySeconds` / Workflow delay / cron `nextAttemptAt`。
4. **人闸**：admin retry、Intake 再建 Issue —— 不是自动框架。

请求内 sleep 硬顶：**单次 delay ≤ 8s**（`DEFAULT_RETRY_CAP_MS`），默认整段墙钟 **~10s**（`DEFAULT_RETRY_WALL_BUDGET_MS`）。更长把 `RetryDecision` 交给 Queue/Workflow。`Retry-After` 超 cap 时截断后仍在请求内再试（与 GitHub 客户端历史行为一致）。

```typescript
import { withRetry, wrapRetryWithCircuit } from 'framework_sdk_worker/resilience/retry';
import { classifyProviderError } from 'framework_sdk_worker/resilience/provider-error';

await wrapRetryWithCircuit(
  () => callUpstream(),
  { name: 'llm-gateway' },
  {
    idempotent: true, // 写操作默认不重试；限流除外，或 retryWrite: true
    provider: 'llm-gateway',
  },
);
```

约定：

- 默认 `maxAttempts=3`（含首次）、指数退避 + **full jitter**、`capMs=8000`。
- `idempotent` 默认 `false`：非幂等只重试 `rate_limit`。
- 组合顺序：**Retry 在外、CircuitBreaker 在内**；`CircuitOpenError` 禁止再进 Retry。
- 分类走 `classifyProviderError` / `RetryDecision`；`quota` / 永久 4xx / `7003` **不计熔断**。
- 调用方已用 Queue 重试时，客户端 `maxAttempts: 1`。
- 熔断默认 **连续失败 3 次 / 60s 半开**；`configureCircuit(name, { failureThreshold, recoveryTimeoutMs })` 可按依赖覆盖。每个下游用独立 `name`。

熔断存储三档（调用方选，SDK 不绑 DO）：

| 档 | API | 适用 |
|---|---|---|
| memory | `isCircuitOpen` / `recordCircuit*` | 请求路径挡本 isolate 风暴；阈值 ≈ `3 × isolate 数` |
| kv | `isCircuitOpenKv` | 跨 isolate best-effort（llm-gateway） |
| durable | `isCircuitOpenDurable` | cron 跨 invocation（R2/D1 适配器）；内存熔断在 cron 上无效 |

半开：恢复窗口过后放行探针；探针失败立即重开。

## 日志规范

规范入口是 `framework_sdk_worker/ops-error`（`createOpsLogger` / `reportOpsError`，带敏感字段脱敏 + 告警邮件）。`framework_sdk_worker/logger` 为轻量场景准备，内部同样过 `sanitizeForLog`。error/message 字段不脱敏（排障主载荷），但告警邮件侧截断封顶。

## 子模块

- `framework_sdk_worker/notify` — notify-worker 客户端
- `framework_sdk_worker/audit-log` — 通用维护日志客户端（`writeMaintenanceLog`，对接 audit-log-worker）
- `framework_sdk_worker/id-generator` — 发号客户端（`generateId`，对接 counter-worker；本地序号器仅供 counter-worker 服务端/单测）
- `framework_sdk_worker/auth` — Bearer 鉴权（常数时间比较）
- `framework_sdk_worker/hono` — Hono 应用骨架
- `framework_sdk_worker/meta` — `GET /v1/meta` 运行时自述（SDK 版本构建时注入 + BUILD_* + 可选 Version Metadata）
- **CLI（≥ 0.4.30）** — `workers-deploy-worker` / `workers-preview-worker`：仓内 `deploy:upload` / `preview:upload`，自动 wrangler ↔ `cf`（见 `cloudflare.config.ts`）；`WORKERS_DEPLOY_RUNTIME=wrangler|cf` 可覆盖
- `framework_sdk_worker/http` — JSON 解析、错误响应、页面 meta 抓取（DoH 预检 + 每跳私网校验）
- `framework_sdk_worker/resilience/retry` — 请求内 `withRetry` / `wrapRetryWithCircuit`（full jitter、幂等闸、可选熔断）
- `framework_sdk_worker/resilience/circuit-breaker` — 熔断（memory / KV / durable）
- `framework_sdk_worker/resilience/provider-error` — `RetryDecision` 分类
- `framework_sdk_worker/r2` — R2 写入封装
- `framework_sdk_worker/r2/gold-price` — 金价 R2 读取
- `framework_sdk_worker/kv` — KV 去重
- `framework_sdk_worker/time` — 时区墙钟（Temporal）：`zonedYmd` / `zonedWallClock` / `zonedIsoString` 等 + 必传 IANA `timeZone`；`TZ_SHANGHAI` / `TZ_UTC`；`shanghai*` 为上海包装
- `framework_sdk_worker/ai` — AI Gateway 配置与 LLM Gateway 客户端
- `framework_sdk_worker/ai/direct` — env.AI 直连统一封装（Agent/tool-loop 场景；超时 + `{ok:false}` 契约 + AI Gateway 注入）
- `framework_sdk_worker/logger` — 轻量日志（带脱敏）
- `framework_sdk_worker/workflow` — step 输出契约（`workflowStepOk/Skip/Err` + 谓词）、CF 实例事件映射（`mapWorkflowInstanceEvent` / `cfTypeToWorkerIoType` / `createWorkflowStreamControl`，ns/source 参数化、taskId 接受 string|number）、Admin SSE（`createWorkflowSseStream` / `workflowEventSseResponse` / `noWorkflowInstanceResponse`）、`stepStages` 信封→阶段纯函数、映射后点分类型谓词
- `framework_sdk_worker/admin-batch-job` — Admin 后台批量任务：`createAdminBatchJob` / `runAdminBatchJobSteps`（按条 `step.do`、跳过已处理 id）、注入 get/put 存储、`isAdminBatchJobStale`（默认约 2 分钟无进度）。Workflow 类仍由各 Worker 自己 export。
- `framework_sdk_worker/intake` — sch1 Intake 组装与提交；通用 dedup 见 [docs/intake-dedup-conventions.md](./docs/intake-dedup-conventions.md)（desk 业务 key 由生产者显式 `dedupKey`）

### `/v1/meta` 接入

```typescript
import { registerMetaRoute } from 'framework_sdk_worker/meta';

registerMetaRoute(app, { workerName: 'invest-rss-worker' });
// Bearer: RULES_ADMIN_TOKEN（可改 authEnvKey）
```

`cloudflare.config.ts` 建议（`cf deploy` 无 `--var`；门户 `--build-meta` 会写入 `BUILD_*` 环境变量）：

```ts
BUILD_COMMIT_SHA: bindings.text((process.env.BUILD_COMMIT_SHA ?? "").trim()),
BUILD_BRANCH: bindings.text((process.env.BUILD_BRANCH ?? "master").trim() || "master"),
BUILD_TIME: bindings.text((process.env.BUILD_TIME ?? "").trim()),
CF_VERSION_METADATA: bindings.versionMetadata(),
```

存量未迁仓仍可用 wrangler `[vars]` + `wrangler deploy --var`。

响应不含 env/secret 值；部署 inventory / env 指纹仍由 deploy-tracker + CF API 负责。
