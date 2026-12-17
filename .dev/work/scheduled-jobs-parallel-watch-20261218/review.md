# Review Report — scheduled-jobs-parallel-watch-20261218

- Task: `scheduled-jobs-parallel-watch-20261218`
- Reviewer: independent `ReviewScheduledJobs` run (read-only, separate context/model configuration)
- Context: Plan + implementation summary + changed source/tests/docs; developer chat excluded.

## Findings

### Initial review — passed, no blocking findings

| Severity | Location | Finding | Resolution |
|---|---|---|---|
| non-blocking | `kaiming/src/runtime/parallel-watch.ts` (`sourceBusy`) | Archived launching chief could be reanimated by `system_notice` because archived state was not checked. | Fixed: `sourceBusy` now returns true for `archivedAt !== null`; added archive/restore test; notice replay still precedes guard. |
| non-blocking | `kaiming/src/runtime/scheduled-jobs.ts` (`runDue`/timer) | Timer `void this.runDue()` could emit an unhandled rejection if due-list/read threw; handler exceptions were caught but outer store reads were not. | Fixed: outer tick catch logs and still resets running/reschedules in `finally`; timer callback attaches `.catch`; added throwing `listDueScheduledJobs` test. |
| non-blocking | `kaiming/test/session-spawn.test.ts` | Spawn notification/session-count assertions were removed; rollback test failed before watch-job insertion, so job rollback was not exercised. | Fixed: restored `spawned.length` / session count assertions; added spy rollback test that throws after `createScheduledJob` inserts and asserts sessions/inputs/job/receipt all rolled back. |
| non-blocking | tests/docs | Validation record pending; timer firing/rescheduling, archived source, and stopped-input no-Task branches lacked tests. | Fixed: added those tests and the validation entry; updated review/test artifacts. |

## Contract checks passed

- Schema v26 migration ordered/idempotent; CRUD/revision CAS sound.
- Spawn batch, child sessions/inputs, watch job and receipt share one transaction; replay preserves `watchJobId`; old receipts without it remain compatible.
- Scheduler uses single earliest-run unref timer, zero timers with no active jobs, reentrancy guard, stop on close, and result handling for noop/trigger/complete/fail.
- Watch settle logic, source-busy guard (open task/inputs/pending interactions/archived), stable notice/request key idempotency, explicit `authorizationRef` guidance, and no auto-merge/git writes confirmed.
- Server lifecycle registers handler, starts after worker, wakes scheduler on spawn, stops before store close.
- Product/technical/prompt docs align with implemented behavior; default `in_place`/on-demand Worktree and no-auto-merge baseline preserved.

## Verdict

**passed** — no blocking correctness defects found; all non-blocking findings addressed and independently rechecked after the final edits.
