import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCHEMA_VERSION, Store } from '../src/store/store.ts';
import {
  JobScheduler,
  PARALLEL_WATCH_INTERVAL_MS,
  type JobHandler,
} from '../src/runtime/scheduled-jobs.ts';

const dirs: string[] = [];
const stores: Store[] = [];

afterEach(() => {
  vi.useRealTimers();
  for (const store of stores.splice(0)) store.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function world(options: { now?: () => string } = {}): { store: Store; path: string; root: string } {
  const root = mkdtempSync(join(tmpdir(), 'kaiming-scheduled-'));
  dirs.push(root);
  const path = join(root, 'state.db');
  const store = new Store({
    path,
    serverEpoch: 1,
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  stores.push(store);
  store.createProject({ id: 'p-1', realPath: join(root, 'project') });
  store.createSession({ id: 'c-1', projectId: 'p-1', roleId: 'chief', cwd: join(root, 'project') });
  return { store, path, root };
}

const wakeInput = {
  inputId: 'i-wake',
  projectId: 'p-1',
  sessionId: 'c-1',
  sourceKey: 'test-wake',
  requestKey: 'test-wake',
  method: 'session.system_notice',
  kind: 'system_notice' as const,
  payload: { content: [{ type: 'text', text: 'wake' }] },
};

describe('scheduled jobs store and scheduler', () => {
  it('creates, migrates and updates durable jobs with revision CAS', () => {
    const w = world();
    const created = w.store.createScheduledJob({
      jobId: 'job-1',
      projectId: 'p-1',
      kind: 'test_job',
      intervalMs: 1000,
      oneShot: false,
      payload: { cursor: 1 },
      nextRunAt: '2026-12-18T00:00:00.000Z',
    });
    expect(created).toMatchObject({
      jobId: 'job-1',
      status: 'active',
      oneShot: false,
      payload: { cursor: 1 },
      revision: 1,
    });
    expect(w.store.nextScheduledRunAt()).toBe('2026-12-18T00:00:00.000Z');
    expect(w.store.listDueScheduledJobs('2026-12-17T23:59:59.000Z')).toEqual([]);
    expect(w.store.listDueScheduledJobs('2026-12-18T00:00:00.000Z')).toHaveLength(1);

    const updated = w.store.updateScheduledJob({
      jobId: 'job-1',
      expectedRevision: 1,
      payload: { cursor: 2 },
      nextRunAt: '2026-12-18T00:01:00.000Z',
      lastRunAt: '2026-12-18T00:00:00.000Z',
      lastError: null,
    });
    expect(updated.revision).toBe(2);
    expect(updated.payload).toEqual({ cursor: 2 });
    expect(() =>
      w.store.updateScheduledJob({ jobId: 'job-1', expectedRevision: 1, lastError: 'stale' }),
    ).toThrow(/VERSION_CONFLICT/);

    const done = w.store.updateScheduledJob({
      jobId: 'job-1',
      expectedRevision: 2,
      status: 'completed',
    });
    expect(done.status).toBe('completed');
    expect(w.store.nextScheduledRunAt()).toBeNull();
    expect(w.store.listDueScheduledJobs('2026-12-19T00:00:00.000Z')).toEqual([]);

    // A v25 database lacks the table: reopening runs the v25 -> v26 migration.
    w.store.close();
    stores.splice(stores.indexOf(w.store), 1);
    const raw = new DatabaseSync(w.path);
    raw.exec('DROP TABLE scheduled_jobs');
    raw.exec('PRAGMA user_version = 25');
    raw.close();
    const migrated = new Store({ path: w.path, serverEpoch: 2 });
    stores.push(migrated);
    expect(migrated.pragmas().userVersion).toBe(SCHEMA_VERSION);
    expect(migrated.listScheduledJobs()).toEqual([]);
    migrated.createScheduledJob({
      jobId: 'job-after-migrate',
      projectId: 'p-1',
      kind: 'test_job',
      intervalMs: 1000,
      oneShot: true,
      nextRunAt: '2026-12-18T00:00:00.000Z',
    });
  });

  it('keeps zero timers without active jobs and one timer with an active job', () => {
    vi.useFakeTimers();
    const w = world();
    const handler: JobHandler = () => ({ kind: 'noop' });
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: { test_job: handler },
      now: () => '2026-12-18T00:00:00.000Z',
    });
    scheduler.start();
    expect(vi.getTimerCount()).toBe(0);
    w.store.createScheduledJob({
      jobId: 'job-1',
      projectId: 'p-1',
      kind: 'test_job',
      intervalMs: PARALLEL_WATCH_INTERVAL_MS,
      oneShot: false,
      nextRunAt: '2026-12-18T00:00:05.000Z',
    });
    scheduler.wake();
    expect(vi.getTimerCount()).toBe(1);
    scheduler.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('applies trigger once and completes a one-shot job', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    w.store.createScheduledJob({
      jobId: 'job-trigger',
      projectId: 'p-1',
      kind: 'trigger_job',
      intervalMs: 1000,
      oneShot: true,
      nextRunAt: now,
    });
    let calls = 0;
    let notified = 0;
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: {
        trigger_job: () => {
          calls += 1;
          return { kind: 'trigger', input: wakeInput };
        },
      },
      notify: () => {
        notified += 1;
      },
      now: () => now,
    });

    expect(await scheduler.runDue()).toBe(1);
    expect(calls).toBe(1);
    expect(notified).toBe(1);
    expect(w.store.getScheduledJob('job-trigger')).toMatchObject({
      status: 'completed',
      lastError: null,
    });
    expect(w.store.getInput('i-wake')?.status).toBe('queued');

    now = '2026-12-18T00:01:00.000Z';
    expect(await scheduler.runDue()).toBe(0);
    expect(calls).toBe(1);
    expect(w.store.listInputs('c-1')).toHaveLength(1);
  });

  it('reschedules recurring noop and fail results, recording lastError', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    w.store.createScheduledJob({
      jobId: 'job-recurring',
      projectId: 'p-1',
      kind: 'recurring_job',
      intervalMs: 1000,
      oneShot: false,
      nextRunAt: now,
    });
    let mode: 'noop' | 'fail' = 'noop';
    let calls = 0;
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: {
        recurring_job: () => {
          calls += 1;
          return mode === 'noop' ? { kind: 'noop' } : { kind: 'fail', error: 'boom' };
        },
      },
      now: () => now,
    });

    await scheduler.runDue();
    expect(calls).toBe(1);
    expect(w.store.getScheduledJob('job-recurring')?.nextRunAt).toBe('2026-12-18T00:00:01.000Z');
    expect(w.store.getScheduledJob('job-recurring')?.lastError).toBeNull();

    now = '2026-12-18T00:00:01.000Z';
    mode = 'fail';
    await scheduler.runDue();
    expect(calls).toBe(2);
    expect(w.store.getScheduledJob('job-recurring')).toMatchObject({
      status: 'active',
      lastError: 'boom',
      nextRunAt: '2026-12-18T00:00:02.000Z',
    });
  });

  it('marks one-shot handler failures as failed and survives a throwing handler', async () => {
    const w = world();
    w.store.createScheduledJob({
      jobId: 'job-throw',
      projectId: 'p-1',
      kind: 'throw_job',
      intervalMs: 1000,
      oneShot: true,
      nextRunAt: '2026-12-18T00:00:00.000Z',
    });
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: {
        throw_job: () => {
          throw new Error('handler exploded');
        },
      },
      now: () => '2026-12-18T00:00:00.000Z',
    });
    expect(await scheduler.runDue()).toBe(1);
    expect(w.store.getScheduledJob('job-throw')).toMatchObject({
      status: 'failed',
      lastError: 'handler exploded',
    });
  });

  it('fires the dynamic timer and reschedules the next run', async () => {
    vi.useFakeTimers();
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    w.store.createScheduledJob({
      jobId: 'job-timer',
      projectId: 'p-1',
      kind: 'timer_job',
      intervalMs: 1000,
      oneShot: false,
      nextRunAt: '2026-12-18T00:00:01.000Z',
    });
    let calls = 0;
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: {
        timer_job: () => {
          calls += 1;
          return { kind: 'noop' };
        },
      },
      now: () => now,
    });
    scheduler.start();
    expect(vi.getTimerCount()).toBe(1);
    now = '2026-12-18T00:00:01.000Z';
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toBe(1);
    expect(w.store.getScheduledJob('job-timer')?.nextRunAt).toBe('2026-12-18T00:00:02.000Z');
    expect(vi.getTimerCount()).toBe(1);
    scheduler.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('logs and survives a due-list store failure without rejecting the timer tick', async () => {
    const w = world();
    const logs: string[] = [];
    const scheduler = new JobScheduler({
      store: w.store,
      handlers: {},
      log: (line) => logs.push(line),
      now: () => '2026-12-18T00:00:00.000Z',
    });
    const spy = vi.spyOn(w.store, 'listDueScheduledJobs').mockImplementation(() => {
      throw new Error('database unavailable');
    });
    await expect(scheduler.runDue()).resolves.toBe(0);
    expect(logs.some((line) => line.includes('scheduled job tick failed: database unavailable'))).toBe(true);
    spy.mockRestore();
  });
});
