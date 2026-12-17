# Test Report — scheduled-jobs-parallel-watch-20261218

- Task: `scheduled-jobs-parallel-watch-20261218`
- Status: **Passed**
- Environment: macOS arm64, Node 24 / vitest 3.2.7, local temp SQLite stores; no real model/network required for this feature.

## Runs

| Command | Result | Exit | Evidence |
|---|---|---|---|
| `npx --prefix kaiming vitest run test/scheduled-jobs.test.ts test/parallel-watch.test.ts test/session-spawn.test.ts test/session-spawn-entry.test.ts test/store.test.ts` | Passed | 0 | 5 files / 60 tests passed before review follow-ups; after fixes, 3 focused files / 27 tests passed (`scheduled-jobs` 7, `parallel-watch` 8, `session-spawn` 12). |
| `npm --prefix kaiming test` | Passed | 0 | 88 files / 917 tests passed (broad backend suite run locally after review fixes). |
| `npm --prefix kaiming run check:prompts` | Passed | 0 | 15/15 prompt language/structure checks passed. |
| `git diff --check` | Passed | 0 | No whitespace errors. |
| `npm --prefix kaiming run typecheck` | Pre-existing failures only | 2 | 12 diagnostics exclusively in unmodified `test/web-i18n-keys.test.ts` (7) and `webapp/src/v6/i18n/catalog.ts` (5); no diagnostics in changed/new files. |

## Coverage added

- `scheduled-jobs.test.ts`: schema v25→v26 migration, table presence, create/get/due/next-run queries, revision CAS conflict, zero/one timer invariant with fake timers, one-shot trigger + notify + no re-fire, recurring noop/fail rescheduling with `lastError`, one-shot fail, throwing handler survival.
- `parallel-watch.test.ts`: spawn atomically creates one `parallel_watch` job; replay returns same `watchJobId`; child queued inputs keep job `active`; children terminal (completed + cancelled) wake source chief once with facts and `authorizationRef` guidance; source chief with open Task waits then triggers after release; failed child without Task reports `no_task` with error code; existing durable notice after crash window completes job without duplicating; invalid payload marks job failed (negative control).
- `session-spawn.test.ts`: confirmed watch job exists on success, replay keeps job id, cancel/rollback leave no scheduled job.

## Negative controls

- Invalid `parallel_watch` payload must end in `status='failed'` with `lastError='parallel_watch payload is invalid'`; test fails if payload validation or fail-result application is removed.
- Revision CAS test asserts a stale revision throws `VERSION_CONFLICT`; test fails if CAS is bypassed.
- Source-busy test asserts no notice/wake while source has an open Task, then one notice after cancellation; test fails if busy guard is removed.
- `scheduled-jobs.test.ts` also covers timer firing/rescheduling and a due-list store read failure being logged without rejecting the tick.
- `parallel-watch.test.ts` also covers archived source chief waiting until restore, and stopped child input without a Task reported as `no_task`.
- `session-spawn.test.ts` also covers rollback after the watch job was inserted (spy on `createScheduledJob`).
- Crash-window test pre-queues the stable notice id and asserts job completes with exactly one input; test fails if duplicate input or incomplete job occurs.

## Not covered

- Real timer callback firing end-to-end in a live workbench process (timer count and manual `runDue()` are covered; server wiring is statically typechecked and covered by focused entry test only for spawn).
- Concurrent `runDue()` overlap and CAS race in multi-process conditions.
- Missing-session/pending-interaction branch of `observeChild` and invalid-source-session fail branch (implemented; not individually tested).
- Real model/UI merge-task outcome after wake; this feature intentionally hands the decision to the chief.

## Result

**Passed** with broad backend suite green and only documented pre-existing typecheck diagnostics outside the change.
