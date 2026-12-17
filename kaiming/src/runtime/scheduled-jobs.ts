/**
 * Durable scheduled jobs: one lightweight host scheduler for one-shot and recurring host work.
 *
 * The scheduler owns no models and no workflow decisions. A job handler observes facts and may
 * enqueue one input into an existing session (through the normal Store.acceptInput path); the
 * session's normal worker then runs it. A job handler never writes project files or `.git`.
 *
 * Idle cost follows claimable work: nothing is scheduled while no job is active, and when jobs
 * exist only the earliest `nextRunAt` owns a single unref'd timer.
 */
import type { AcceptInputParams, ScheduledJobRow, Store } from '../store/store.ts';

/** Built-in parallel-spawn watcher kind. */
export const PARALLEL_WATCH_KIND = 'parallel_watch';
/** How often an unsettled parallel batch is rechecked. */
export const PARALLEL_WATCH_INTERVAL_MS = 5_000;

export interface JobTickContext {
  readonly store: Store;
  readonly job: ScheduledJobRow;
  /** Current clock value as ISO timestamp, captured before the handler runs. */
  readonly now: string;
  readonly log: (line: string) => void;
}

/**
 * A handler's answer for one due tick. `trigger` enqueues the supplied input through the store's
 * idempotent accept path, then the job advances (one-shot completes, recurring schedules next).
 * `complete` and `fail` apply to the job itself; `noop` only reschedules the next check.
 */
export type JobTickResult =
  | {
      readonly kind: 'noop';
      readonly nextRunAt?: string;
      readonly payload?: unknown;
    }
  | {
      readonly kind: 'trigger';
      readonly input: AcceptInputParams;
      readonly nextRunAt?: string;
      readonly payload?: unknown;
    }
  | {
      readonly kind: 'complete';
      readonly payload?: unknown;
    }
  | {
      readonly kind: 'fail';
      readonly error: string;
      readonly nextRunAt?: string;
      readonly payload?: unknown;
    };

export type JobHandler = (context: JobTickContext) => JobTickResult | Promise<JobTickResult>;

export interface JobSchedulerOptions {
  readonly store: Store;
  readonly handlers: Readonly<Record<string, JobHandler>>;
  /** Wake path after a trigger input is durably queued (the worker's notify). */
  readonly notify?: () => void;
  /** Injectable clock, primarily for deterministic tests. */
  readonly now?: () => string;
  readonly log?: (line: string) => void;
}

function timeOf(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function addMs(iso: string, ms: number): string {
  return new Date(timeOf(iso) + ms).toISOString();
}

export class JobScheduler {
  private readonly store: Store;
  private readonly handlers: Readonly<Record<string, JobHandler>>;
  private readonly notify: (() => void) | undefined;
  private readonly now: () => string;
  private readonly log: (line: string) => void;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopped = true;
  private running = false;

  constructor(options: JobSchedulerOptions) {
    this.store = options.store;
    this.handlers = options.handlers;
    this.notify = options.notify;
    this.now = options.now ?? (() => new Date().toISOString());
    this.log = options.log ?? (() => undefined);
  }

  start(): void {
    this.stopped = false;
    this.schedule();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  /** A new job was written or a job changed: recompute the single earliest timer. */
  wake(): void {
    if (!this.stopped) this.schedule();
  }

  /**
   * Run every job due at the current clock. Exposed for tests and for an explicit wake; the timer
   * calls it too. A concurrent call is a no-op because one scheduler loop owns durable updates.
   */
  async runDue(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    let processed = 0;
    try {
      const due = this.store.listDueScheduledJobs(this.now());
      for (const job of due) {
        const handler = this.handlers[job.kind];
        let result: JobTickResult;
        if (handler === undefined) {
          result = { kind: 'fail', error: `no handler registered for scheduled job kind ${job.kind}` };
        } else {
          try {
            result = await handler({ store: this.store, job, now: this.now(), log: this.log });
          } catch (error) {
            result = { kind: 'fail', error: error instanceof Error ? error.message : String(error) };
          }
        }
        // Re-read after an async handler: another writer (or a previous attempt before a crash)
        // may have already advanced this row.
        const current = this.store.getScheduledJob(job.jobId);
        if (current === undefined || current.status !== 'active') continue;
        try {
          this.apply(current, result);
          processed += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.log(`scheduled job ${current.jobId} failed while applying result: ${message}`);
          try {
            this.store.updateScheduledJob({
              jobId: current.jobId,
              expectedRevision: current.revision,
              lastRunAt: this.now(),
              lastError: message,
              ...(current.oneShot
                ? { status: 'failed' as const }
                : { nextRunAt: addMs(this.now(), current.intervalMs) }),
            });
          } catch {
            // A CAS loss means another path already owns the row; the next timer will re-read it.
          }
        }
      }
    } catch (error) {
      this.log(`scheduled job tick failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      this.running = false;
      this.schedule();
    }
    return processed;
  }

  private apply(job: ScheduledJobRow, result: JobTickResult): void {
    const now = this.now();
    let status = job.status;
    let nextRunAt = job.nextRunAt;
    let lastError: string | null = null;
    let payload = result.payload !== undefined ? result.payload : job.payload;

    switch (result.kind) {
      case 'noop':
        nextRunAt = result.nextRunAt ?? addMs(now, job.intervalMs);
        break;
      case 'trigger':
        this.store.acceptInput(result.input);
        try {
          this.notify?.();
        } catch (error) {
          this.log(`scheduled job ${job.jobId} notify failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (job.oneShot) {
          status = 'completed';
        } else {
          nextRunAt = result.nextRunAt ?? addMs(now, job.intervalMs);
        }
        break;
      case 'complete':
        status = 'completed';
        break;
      case 'fail':
        lastError = result.error;
        if (job.oneShot) {
          status = 'failed';
        } else {
          nextRunAt = result.nextRunAt ?? addMs(now, job.intervalMs);
        }
        break;
    }

    this.store.updateScheduledJob({
      jobId: job.jobId,
      expectedRevision: job.revision,
      status,
      nextRunAt,
      lastRunAt: now,
      lastError,
      payload,
    });
  }

  private schedule(): void {
    if (this.stopped) return;
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    let nextRunAt: string | null;
    try {
      nextRunAt = this.store.nextScheduledRunAt();
    } catch (error) {
      this.log(`scheduled job timer read failed: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    if (nextRunAt === null) return;
    const delay = Math.max(0, timeOf(nextRunAt) - timeOf(this.now()));
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.runDue().catch((error) => {
        this.log(`scheduled job timer failed: ${error instanceof Error ? error.message : String(error)}`);
      });
    }, delay);
    (this.timer as { unref?: () => void }).unref?.();
  }
}
