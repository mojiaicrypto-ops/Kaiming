# 定时任务框架与并行批次监控 Plan

- Task: `scheduled-jobs-parallel-watch-20261218`
- Status: **Completed**
- User decision: 2026-12-18 — 直接实现；一次性落地定时任务核心 + 第一个内建插件 `parallel_watch`，不实现 Git Issue 等后续具体插件。
Verification profile: broad

## Goal

新增轻量持久化定时任务框架，并用它承接 `session(op=spawn)` 的并行批监控：子会话全部停稳后，由宿主唤醒原主管会话；原主管按既有授权与交付流程自行创建合并 Task / 使用受控 merge/cleanup，监控器不自动合并、不写 `.git`、不跳过独立 Review/Test。

## Acceptance

1. SQLite schema v25 → v26 新增 `scheduled_jobs`（重启不丢、active 任务可恢复）；Store 提供创建、查询、到期扫描、CAS 更新、下次运行时间查询。
2. `JobScheduler` 按活跃任务最小 `nextRunAt` 使用动态 timer：没有 active job 时不保留定时器；支持异步 handler、错误记录、单进程防重入；服务 close 时停止 timer。
3. `JobHandler` 结果支持 `noop` / `trigger` / `complete` / `fail`；`trigger` 通过 `store.acceptInput` 投递带稳定 `requestKey` 的输入并唤醒 worker，重复执行不重复投递。
4. `session(op=spawn)` 在同一 SQLite 事务中创建 `oneShot` `parallel_watch` job（payload 记录 sourceSessionId/sourceInputId/confirmationInteractionId/childSessionIds/backlogIds）；同一 spawn 重放返回同一 job，事务失败不留下半批或孤立 job。
5. `parallel_watch` 仅在所有子会话无 queued/processing/interrupted 输入、无 pending interaction、且其 Task 均到终态（completed/cancelled；无 Task 的失败/停止输入作为异常终态）后触发；任一子会话仍运行时 noop。
6. 唤醒原主管前检查原主管无未结束 Task、无排队/运行中/待恢复输入、无 pending interaction；忙则保持 active 后移 `nextRunAt`；同 job 稳定 notice inputId/requestKey 保证重启后幂等。
7. 唤醒消息携带真实子会话/Task/分支/工作区事实与 spawn 确认 `confirmationInteractionId`，明确要求主管用 `authorizationRef:{interactionId}` 创建后续 Task；不自动改主分支。
8. 测试覆盖：v25→v26 迁移、job CRUD/CAS、零定时器、动态调度与 handler 异常、trigger 去重、spawn 原子创建/回放/回滚、parallel_watch 未完成 noop、全部终态 trigger、源 Chief 忙等待、重启幂等、失败/取消异常通知；含负向控制。
9. 更新产品/技术/提示词契约与验证记录；保留当前默认 `in_place`/按需 Worktree 与不自动合并底线。

## Scope

`kaiming/src/store/store.ts`
`kaiming/src/runtime/scheduled-jobs.ts`
`kaiming/src/runtime/parallel-watch.ts`
`kaiming/src/tools/session-tools.ts`
`kaiming/src/server/main.ts`
`kaiming/test/scheduled-jobs.test.ts`
`kaiming/test/parallel-watch.test.ts`
`kaiming/test/session-spawn.test.ts`
`kaiming/test/store.test.ts`
`docs/productnew/modules/chief-conversation.md`
`docs/productnew/acceptance.md`
`docs/technicalnew/agents-and-tools.md`
`docs/technicalnew/architecture.md`
`docs/technicalnew/storage-and-recovery.md`
`docs/technicalnew/prompts/chief.md`
`docs/technicalnew/validation.md`
`.dev/work/scheduled-jobs-parallel-watch-20261218/plan.md`
`.dev/work/scheduled-jobs-parallel-watch-20261218/implementation.md`
`.dev/work/scheduled-jobs-parallel-watch-20261218/review.md`
`.dev/work/scheduled-jobs-parallel-watch-20261218/test.md`
`.dev/work/scheduled-jobs-parallel-watch-20261218/settlement.md`

## Implementation steps

1. Store schema v26 + migration + scheduled job types/CRUD/CAS/query; add tasks-by-chief-session query.
2. `scheduled-jobs.ts`: dynamic single-timer scheduler, handler registry, result application, trigger acceptInput + worker notify, clean stop.
3. `parallel-watch.ts`: payload validation, child settle detection, source idle guard, stable notice, explicit authorizationRef instructions.
4. `spawnChiefSessions`: create watch job atomically for each committed spawn batch; replay preserves job id; return `watchJobId`.
5. `session(op=spawn)`: update confirmation text and response with monitor semantics; no automatic merge.
6. `server/main.ts`: register `parallel_watch` handler, start scheduler after worker, stop on close, notify scheduler after spawn.
7. Tests and docs; run focused tests, typecheck, prompt-language check; independent review/test where possible; settlement commit.

## Out of scope

- Git Issue / external network plugin implementation (only framework interface).
- Frontend scheduled-job management UI.
- Automatic merge, rebase, conflict resolution, or bypassing independent Review/Test.
- Changing Worktree allocation policy or sandbox boundaries.

## Risks / rollback

- Scheduler timer could keep process alive if not unref/stopped: `unref()` and `stop()` on server close; tests assert no active job timeout.
- Trigger side effects + job update are two DB operations; stable notice input id/requestKey makes crash/restart replay idempotent.
- Triggering original chief while it has an open Task would violate one-open-Task-per-chief: guard on currentTaskId/open Tasks/busy inputs; wait instead.
- Old spawn receipts lack `watchJobId`: replay remains compatible (optional field), old batches are not retroactively watched.
- Rollback: remove v26 migration/table and scheduler/plugin, revert spawn job creation and docs; no existing data rewritten.
