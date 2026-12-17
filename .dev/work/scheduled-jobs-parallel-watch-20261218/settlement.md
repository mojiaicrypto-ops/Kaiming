# Settlement Report — scheduled-jobs-parallel-watch-20261218

- Task: `scheduled-jobs-parallel-watch-20261218`
- Status: **Completed**
- Plan: `.dev/work/scheduled-jobs-parallel-watch-20261218/plan.md`
- Implementation: `.dev/work/scheduled-jobs-parallel-watch-20261218/implementation.md`
- Review: `.dev/work/scheduled-jobs-parallel-watch-20261218/review.md` (independent, **passed**)
- Test: `.dev/work/scheduled-jobs-parallel-watch-20261218/test.md` (**passed**)

## Stable facts

1. Store schema is now **v26** with `scheduled_jobs` and `(status, nextRunAt)` index; old databases migrate by creating an empty table only.
2. `JobScheduler` is a host-side durable scheduler: single dynamic unref timer for the earliest active job, zero timers when no active jobs, handler results `noop/trigger/complete/fail`, revision CAS, injectable clock, error logging, stop on server close.
3. `session(op=spawn)` atomically creates chief sessions, first user inputs, batch receipt and one `parallel_watch` one-shot job; response includes `watchJobId`; replay preserves it; cancel/rollback leave no job.
4. `parallel_watch` waits until every child has no queued/processing/interrupted input, no pending interaction, and terminal Task outcomes (completed/cancelled/no-Task failed/stopped); the launching chief must be unarchived, free of open Tasks, no busy inputs and no pending interactions. It then queues one stable `system_notice` with child facts and spawn confirmation interaction; it never auto-merges or writes `.git`.
5. The notice instructs the chief to use `authorizationRef:{interactionId}` when creating a merge Task and to use existing controlled merge/cleanup or standard merge Task verification flow.

## Updated authoritative documents

- `docs/productnew/modules/chief-conversation.md` — C-07 spawn monitor/wake behavior and non-auto-merge boundary.
- `docs/productnew/acceptance.md` — AC-67 extended for batch monitor, wake, authorization, busy wait and no auto-merge.
- `docs/technicalnew/agents-and-tools.md` — `session(op=spawn)` creates `parallel_watch`, atomic job/receipt, scheduler wake semantics.
- `docs/technicalnew/architecture.md` — A5 parallel spawn + monitor lifecycle.
- `docs/technicalnew/storage-and-recovery.md` — v25→v26 migration and durable spawn/watch record.
- `docs/technicalnew/prompts/chief.md` — woken chief inspects facts and creates merge Task/uses controlled merge; no automatic merge promise.
- `docs/technicalnew/validation.md` — new 2026-12-18 validation entry.

## Task artifacts archived

- `.dev/work/scheduled-jobs-parallel-watch-20261218/plan.md`
- `.dev/work/scheduled-jobs-parallel-watch-20261218/implementation.md`
- `.dev/work/scheduled-jobs-parallel-watch-20261218/review.md`
- `.dev/work/scheduled-jobs-parallel-watch-20261218/test.md`
- `.dev/work/scheduled-jobs-parallel-watch-20261218/settlement.md`

## No change

- No frontend UI for scheduled jobs.
- No external Git Issue/network plugin implementation; only `JobHandler` extension point exists.
- No changes to Worktree allocation policy, sandbox boundaries, merge rules, or existing RPC methods.
- No migration of old spawn receipts; old batches without `watchJobId` are not retroactively watched.

## Verification result

- `npm --prefix kaiming test` — 88 files / 917 tests passed.
- Focused `scheduled-jobs` 7, `parallel-watch` 8, `session-spawn` 12 plus spawn-entry/store tests passed.
- `npm --prefix kaiming run check:prompts` — 15/15 passed.
- `git diff --check` — clean.
- `npm --prefix kaiming run typecheck` — only pre-existing 12 diagnostics in `test/web-i18n-keys.test.ts` and `webapp/src/v6/i18n/catalog.ts`; changed/new files have zero diagnostics.
- Independent Review — passed (including confirmation after fixes); independent Test — passed.

## Completion gate

`passed` — code, tests, docs, task artifacts, and required git commit are ready; settlement commit recorded below.
