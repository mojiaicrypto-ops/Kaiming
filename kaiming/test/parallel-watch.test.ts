import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Store, type SpawnChiefSessionsParams, type TaskRow } from '../src/store/store.ts';
import { JobScheduler, PARALLEL_WATCH_KIND } from '../src/runtime/scheduled-jobs.ts';
import { createParallelWatchHandler } from '../src/runtime/parallel-watch.ts';

const dirs: string[] = [];
const stores: Store[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function world(options: { now?: () => string } = {}): { store: Store; root: string; cwd: string } {
  const root = mkdtempSync(join(tmpdir(), 'kaiming-parallel-watch-'));
  dirs.push(root);
  const cwd = join(root, 'project');
  mkdirSync(join(cwd, '.dev/product'), { recursive: true });
  writeFileSync(join(cwd, '.dev/product/spec.md'), '# spec\n');
  const store = new Store({
    path: join(root, 'state.db'),
    serverEpoch: 1,
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  stores.push(store);
  store.createProject({ id: 'p-1', realPath: cwd });
  store.createSession({ id: 'c-1', projectId: 'p-1', roleId: 'chief', cwd, title: 'source chief' });
  return { store, root, cwd };
}

function spawnParams(): SpawnChiefSessionsParams {
  return {
    projectId: 'p-1',
    sourceSessionId: 'c-1',
    sourceInputId: 'i-source',
    confirmationInteractionId: 'q-confirm',
    requestKey: 'spawn:watch-test',
    targets: [
      { backlogId: 'B-1', title: 'one', goal: 'one', scopeSummary: 'one', instruction: 'one' },
      { backlogId: 'B-2', title: 'two', goal: 'two', scopeSummary: 'two', instruction: 'two' },
    ],
  };
}

function finishFirstInput(
  store: Store,
  sessionId: string,
  status: 'completed' | 'failed' | 'stopped' = 'completed',
): void {
  const claimed = store.claimNextInput(sessionId);
  if (claimed.kind !== 'claimed') throw new Error(`expected a queued input for ${sessionId}, got ${claimed.kind}`);
  const finished = store.finishInput({
    inputId: claimed.input.inputId,
    expectedRevision: claimed.input.revision,
    status,
    ...(status === 'failed' ? { errorCode: 'TEST_FAILED', errorMessage: 'test failure' } : {}),
  });
  if (!finished) throw new Error(`could not finish input for ${sessionId}`);
}

function openReadTask(store: Store, root: string, chiefSessionId: string, id: string): TaskRow {
  return store.createTask({
    id,
    projectId: 'p-1',
    chiefSessionId,
    ownerEpoch: 1,
    type: 'read',
    workKind: 'investigate',
    requiresTest: false,
    goal: `goal ${id}`,
    scope: `scope ${id}`,
    acceptanceRefs: [],
    basisRefs: [],
    planRef: { storage: 'server', path: join(root, 'work', id, 'plan.md'), sha256: id },
    authorizationRefs: [],
    sourceInputId: 'i-source',
  });
}

function completeReadTask(store: Store, root: string, chiefSessionId: string, id: string): TaskRow {
  const task = openReadTask(store, root, chiefSessionId, id);
  const memberSessionId = `m-${id}`;
  const memberInputId = `i-${id}`;
  store.createTaskSessions({
    taskId: task.id,
    members: [
      {
        sessionId: memberSessionId,
        taskId: task.id,
        roleId: 'investigator',
        phase: task.phase,
        label: 'investigation',
        instructions: 'investigate',
        refs: [],
        dependencies: [],
        expectedKind: 'investigation',
        inputId: memberInputId,
        inputPayload: { content: [{ type: 'text', text: 'investigate' }] },
      },
    ],
  });
  const claimed = store.claimNextInput(memberSessionId);
  if (claimed.kind !== 'claimed') throw new Error(`expected investigation input, got ${claimed.kind}`);
  const finished = store.finishInput({
    inputId: claimed.input.inputId,
    expectedRevision: claimed.input.revision,
    status: 'completed',
  });
  if (!finished) throw new Error('could not finish investigation input');
  store.recordResult({
    resultId: `r-${id}`,
    taskId: task.id,
    sessionId: memberSessionId,
    inputId: memberInputId,
    roleId: 'investigator',
    kind: 'investigation',
    summary: 'investigated',
    bodyRef: { storage: 'server', path: join(root, 'work', task.id, 'report.md'), sha256: id },
    basisRefs: [],
    checks: [],
  });
  const ended = store.endTask({ taskId: task.id, completionResultId: `r-${id}` });
  if (!ended.ok) throw new Error(`task did not complete: ${ended.gaps.join('; ')}`);
  return ended.task;
}

function schedulerFor(
  store: Store,
  now: () => string,
  onNotify: () => void,
): JobScheduler {
  return new JobScheduler({
    store,
    handlers: { [PARALLEL_WATCH_KIND]: createParallelWatchHandler() },
    notify: onNotify,
    now,
  });
}

describe('parallel_watch', () => {
  it('is created atomically with a spawn batch and replayed with the same job id', () => {
    const w = world();
    const params = spawnParams();
    const first = w.store.spawnChiefSessions(params);
    const second = w.store.spawnChiefSessions(params);
    expect(first.created).toBe(true);
    expect(first.watchJobId).toBeTypeOf('string');
    expect(second.created).toBe(false);
    expect(second.watchJobId).toBe(first.watchJobId);
    expect(w.store.listScheduledJobs()).toHaveLength(1);

    const job = w.store.getScheduledJob(first.watchJobId ?? '');
    expect(job).toMatchObject({
      kind: PARALLEL_WATCH_KIND,
      oneShot: true,
      status: 'active',
      intervalMs: 5000,
    });
    expect(job?.payload).toMatchObject({
      sourceSessionId: 'c-1',
      sourceInputId: 'i-source',
      confirmationInteractionId: 'q-confirm',
      childSessionIds: first.sessions.map((session) => session.sessionId),
      backlogIds: ['B-1', 'B-2'],
    });
  });

  it('waits while children run, then wakes the source chief with explicit facts and authorization', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    let notified = 0;
    const scheduler = schedulerFor(w.store, () => now, () => {
      notified += 1;
    });

    // The spawn inputs are still queued: the watcher must not wake or complete the job.
    now = '2026-12-18T00:00:05.000Z';
    expect(await scheduler.runDue()).toBe(1);
    expect(w.store.getScheduledJob(jobId)).toMatchObject({
      status: 'active',
      lastError: null,
      nextRunAt: '2026-12-18T00:00:10.000Z',
    });
    expect(w.store.listInputs('c-1')).toHaveLength(0);

    finishFirstInput(w.store, childIds[0] as string);
    finishFirstInput(w.store, childIds[1] as string);
    const taskOne = completeReadTask(w.store, w.root, childIds[0] as string, 't-child-one');
    const taskTwo = openReadTask(w.store, w.root, childIds[1] as string, 't-child-two');
    const cancelled = w.store.controlTask({ taskId: taskTwo.id, command: 'cancel' });
    expect(cancelled.status).toBe('cancelled');
    expect(taskOne.status).toBe('completed');

    now = '2026-12-18T00:00:10.000Z';
    await scheduler.runDue();
    expect(notified).toBe(1);
    expect(w.store.getScheduledJob(jobId)).toMatchObject({
      status: 'completed',
      lastError: null,
    });
    const sourceInputs = w.store.listInputs('c-1');
    expect(sourceInputs).toHaveLength(1);
    const notice = sourceInputs[0];
    expect(notice).toMatchObject({
      kind: 'system_notice',
      sourceKey: `parallel-watch:${jobId}`,
      inputId: `notice-parallel-watch-${jobId}`,
    });
    const noticePayload = JSON.parse(notice?.payload ?? '{}') as {
      content?: Array<{ text?: string }>;
    };
    const noticeText = noticePayload.content?.[0]?.text ?? '';
    expect(noticeText).toContain(taskOne.id);
    expect(noticeText).toContain(taskTwo.id);
    expect(noticeText).toContain('q-confirm');
    expect(noticeText).toContain('authorizationRef: {"interactionId":"q-confirm"}');
    expect(noticeText).toContain('No merge or cleanup has been performed');
    expect(w.store.listTasksByChiefSession('c-1')).toEqual([]);
  });

  it('waits while the source chief has an open Task and triggers once it becomes free', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    for (const childId of childIds) {
      finishFirstInput(w.store, childId);
      completeReadTask(w.store, w.root, childId, `t-${childId}`);
    }
    const sourceTask = openReadTask(w.store, w.root, 'c-1', 't-source-busy');
    let notified = 0;
    const scheduler = schedulerFor(w.store, () => now, () => {
      notified += 1;
    });

    now = '2026-12-18T00:00:05.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('active');
    expect(w.store.listInputs('c-1')).toHaveLength(0);
    expect(notified).toBe(0);
    expect(sourceTask.status).toBe('active');

    w.store.controlTask({ taskId: sourceTask.id, command: 'cancel' });
    now = '2026-12-18T00:00:10.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('completed');
    expect(w.store.listInputs('c-1')).toHaveLength(1);
    expect(notified).toBe(1);
  });

  it('reports a child that failed without creating a Task instead of hanging forever', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    finishFirstInput(w.store, childIds[0] as string);
    completeReadTask(w.store, w.root, childIds[0] as string, 't-child-ok');
    finishFirstInput(w.store, childIds[1] as string, 'failed');
    const scheduler = schedulerFor(w.store, () => now, () => undefined);

    now = '2026-12-18T00:00:05.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('completed');
    const notice = w.store.listInputs('c-1')[0];
    const noticePayload = JSON.parse(notice?.payload ?? '{}') as {
      content?: Array<{ text?: string }>;
    };
    const noticeText = noticePayload.content?.[0]?.text ?? '';
    expect(noticeText).toContain('"outcome":"no_task"');
    expect(noticeText).toContain('"errorCode":"TEST_FAILED"');
  });

  it('treats a stopped input without a Task as a terminal no_task outcome', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    finishFirstInput(w.store, childIds[0] as string);
    completeReadTask(w.store, w.root, childIds[0] as string, 't-child-ok');
    finishFirstInput(w.store, childIds[1] as string, 'stopped');
    const scheduler = schedulerFor(w.store, () => now, () => undefined);
    now = '2026-12-18T00:00:05.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('completed');
    const notice = w.store.listInputs('c-1')[0];
    const noticeText =
      (JSON.parse(notice?.payload ?? '{}') as { content?: Array<{ text?: string }> }).content?.[0]?.text ?? '';
    expect(noticeText).toContain('"outcome":"no_task"');
    expect(noticeText).toContain('"lastInputStatus":"stopped"');
    expect(noticeText).toContain('"errorCode":null');
  });

  it('waits while the launching chief is archived and wakes it after restore', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    for (const childId of childIds) {
      finishFirstInput(w.store, childId);
      completeReadTask(w.store, w.root, childId, `t-${childId}`);
    }
    const source = w.store.getSession('c-1');
    if (source === undefined) throw new Error('source chief missing');
    w.store.archiveSession({
      sessionId: 'c-1',
      expectedRevision: source.revision,
      archived: true,
    });
    const scheduler = schedulerFor(w.store, () => now, () => undefined);
    now = '2026-12-18T00:00:05.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('active');
    expect(w.store.listInputs('c-1')).toHaveLength(0);

    const archived = w.store.getSession('c-1');
    if (archived === undefined) throw new Error('archived source chief missing');
    w.store.archiveSession({
      sessionId: 'c-1',
      expectedRevision: archived.revision,
      archived: false,
    });
    now = '2026-12-18T00:00:10.000Z';
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('completed');
    expect(w.store.listInputs('c-1')).toHaveLength(1);
  });

  it('completes without duplicating an already-queued notice after a crash window', async () => {
    let now = '2026-12-18T00:00:00.000Z';
    const w = world({ now: () => now });
    const spawned = w.store.spawnChiefSessions(spawnParams());
    const jobId = spawned.watchJobId ?? '';
    const childIds = spawned.sessions.map((session) => session.sessionId);
    for (const childId of childIds) {
      finishFirstInput(w.store, childId);
      completeReadTask(w.store, w.root, childId, `t-${childId}`);
    }
    const noticeId = `notice-parallel-watch-${jobId}`;
    w.store.acceptInput({
      inputId: noticeId,
      projectId: 'p-1',
      sessionId: 'c-1',
      sourceKey: `parallel-watch:${jobId}`,
      requestKey: noticeId,
      method: 'session.system_notice',
      kind: 'system_notice',
      payload: { content: [{ type: 'text', text: 'already queued' }] },
    });
    now = '2026-12-18T00:00:05.000Z';
    const scheduler = schedulerFor(w.store, () => now, () => undefined);
    await scheduler.runDue();
    expect(w.store.getScheduledJob(jobId)?.status).toBe('completed');
    expect(w.store.listInputs('c-1')).toHaveLength(1);
  });

  it('marks invalid payloads failed as a negative control', async () => {
    const w = world();
    w.store.createScheduledJob({
      jobId: 'job-bad',
      projectId: 'p-1',
      kind: PARALLEL_WATCH_KIND,
      intervalMs: 5000,
      oneShot: true,
      payload: { sourceSessionId: 'c-1' },
      nextRunAt: '2026-12-18T00:00:00.000Z',
    });
    const scheduler = schedulerFor(w.store, () => '2026-12-18T00:00:00.000Z', () => undefined);
    await scheduler.runDue();
    expect(w.store.getScheduledJob('job-bad')).toMatchObject({
      status: 'failed',
      lastError: 'parallel_watch payload is invalid',
    });
  });
});
