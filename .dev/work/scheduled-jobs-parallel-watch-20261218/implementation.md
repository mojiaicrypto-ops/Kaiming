# Implementation Summary — scheduled-jobs-parallel-watch-20261218

- Task: `scheduled-jobs-parallel-watch-20261218`
- Status: **Completed**
- Plan: `.dev/work/scheduled-jobs-parallel-watch-20261218/plan.md`

## Changed

| Path | Purpose |
|---|---|
| `kaiming/src/store/store.ts` | Schema v26 `scheduled_jobs` table + migration, scheduled job row types/CRUD/CAS/due queries, `listTasksByChiefSession`; `spawnChiefSessions` atomically creates a `parallel_watch` one-shot job and returns `watchJobId` (replay preserves it). |
| `kaiming/src/runtime/scheduled-jobs.ts` | `JobScheduler` with dynamic earliest-run timer, unref, stop, revision CAS, handler result application (noop/trigger/complete/fail), trigger input via `Store.acceptInput`, worker notify callback, handler error capture. |
| `kaiming/src/runtime/parallel-watch.ts` | Built-in `parallel_watch` handler; child settle detection across inputs, pending interactions, and Tasks; source-chief busy guard; stable notice input id; facts + confirmation interaction + explicit `authorizationRef` guidance; no merge/git writes. |
| `kaiming/src/tools/session-tools.ts` | Spawn confirmation now declares host wake/merge-Task follow-up and monitor does not auto-merge; result includes optional `watchJobId` on create/replay. |
| `kaiming/src/server/main.ts` | Registers scheduler/handler, starts scheduler with worker, wakes scheduler after spawn, stops scheduler before server close. |
| `kaiming/test/scheduled-jobs.test.ts` | Store migration/CRUD/CAS and scheduler zero-timer/trigger/recurring/failure behavior. |
| `kaiming/test/parallel-watch.test.ts` | Spawn job atomic creation/replay, child settle wait, source-busy wait, no-Task failure notice, crash-window existing notice, invalid payload negative control. |
| `kaiming/test/session-spawn.test.ts` | Spawn result/watch job assertions; cancel and rollback leave no scheduled job. |

## Behavior

- `session(op=spawn)` atomically creates independent chief sessions, their first user inputs, the batch receipt, and one `parallel_watch` one-shot job.
- The host scheduler observes only active jobs with the earliest `nextRunAt`; no active jobs means no timer.
- When every child session has no unsettled inputs/pending interactions and its Task is terminal (completed/cancelled; failed input with no Task also terminal), the watcher checks the source chief is idle/no open Task and queues one durable `system_notice`.
- The notice contains child facts and the original spawn confirmation interaction; the chief must explicitly pass `authorizationRef:{interactionId}` if it creates a merge Task. The watcher never merges, rebases, deletes branches, or writes `.git`.
- Existing IDs/request keys make wake replay idempotent; busy source chief or unsettled children keep the job active and reschedule.

## Plan deviations

- Watch job is created for every committed spawn batch (including single-target) rather than only two-target batches; this matches the single `parallel_watch` batch invariant and lets the source chief decide whether any merge/cleanup is needed.
- `JobScheduler.runDue()` is callable directly without `start()` (tests and explicit host ticks); timer scheduling still respects `start()`/`stop()`.

## Document impact

Updated: `docs/productnew/modules/chief-conversation.md`, `docs/productnew/acceptance.md`, `docs/technicalnew/agents-and-tools.md`, `docs/technicalnew/architecture.md`, `docs/technicalnew/storage-and-recovery.md`, `docs/technicalnew/prompts/chief.md`, and to-be-updated `docs/technicalnew/validation.md`.

## Remaining risks

- Child session that becomes idle with an open Task but no queued/processing input/pending interaction is treated as unsettled; it will wait until resumed/cancelled. This avoids premature wake but can leave an active watch if a child wedges without host recovery.
- `npx tsc --noEmit` currently reports pre-existing errors in `test/web-i18n-keys.test.ts` and `webapp/src/v6/i18n/catalog.ts`; changed files have no reported type errors.
