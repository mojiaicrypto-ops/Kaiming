import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Store, type SpawnChiefSessionsParams } from '../src/store/store.ts';
import { createSessionSpawnTool, type SessionSpawnContext } from '../src/tools/session-tools.ts';
import { createTaskTool, type TaskToolContext } from '../src/tools/task-tools.ts';

const dirs: string[] = [];
const stores: Store[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const BACKLOG = [
  '# 待办',
  '',
  '### B-1 第一项',
  '- 状态: open',
  '- 规格: .dev/product/spec.md#1',
  '',
  '### B-2 第二项',
  '- 状态: open',
  '- 规格: .dev/product/spec.md#1',
  '',
  '### B-3 已关闭',
  '- 状态: done',
  '- 说明: 已完成',
  '',
  '### B-4 没有规格',
  '- 状态: open',
  '',
  '### B-5 已有设计',
  '- 状态: open',
  '- 规格: .dev/product/spec.md#1',
  '- Task: t-design',
].join('\n');

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    'git',
    ['-C', cwd, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

interface World {
  readonly root: string;
  readonly cwd: string;
  readonly store: Store;
}

function world(options: { git?: boolean; now?: () => string } = {}): World {
  const root = mkdtempSync(join(tmpdir(), 'kaiming-spawn-'));
  dirs.push(root);
  const cwd = join(root, 'project');
  mkdirSync(join(cwd, '.dev/product'), { recursive: true });
  writeFileSync(join(cwd, '.dev/product/spec.md'), '# spec\n');
  writeFileSync(join(cwd, '.dev/backlog.md'), BACKLOG);
  if (options.git !== false) {
    git(cwd, 'init', '--quiet');
    git(cwd, 'add', '--all');
    git(cwd, 'commit', '--quiet', '-m', 'base');
  }
  const store = new Store({
    path: join(root, 'state.db'),
    serverEpoch: 1,
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  stores.push(store);
  store.createProject({ id: 'p-1', realPath: cwd });
  store.createSession({ id: 'c-1', projectId: 'p-1', roleId: 'chief', cwd, title: 'Chief One' });
  return { root, cwd, store };
}

function target(backlogId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    backlogId,
    goal: `实施 ${backlogId}`,
    scopeSummary: `预计改动 ${backlogId} 所在模块`,
    ...overrides,
  };
}

function context(w: World, options: {
  readonly confirm?: () => Promise<boolean>;
  readonly hasUI?: boolean;
  readonly sessionId?: string;
  readonly inputId?: string;
  readonly interactionId?: string;
  readonly onSpawned?: (sessions: readonly unknown[]) => void;
} = {}): SessionSpawnContext {
  return {
    store: w.store,
    sessionId: options.sessionId ?? 'c-1',
    projectId: 'p-1',
    cwd: w.cwd,
    inputId: options.inputId ?? 'i-run',
    lastInteractionId: () => options.interactionId ?? 'q-1',
    ...(options.onSpawned === undefined ? {} : { onSpawned: options.onSpawned }),
  };
}

function fakeCtx(confirm: () => Promise<boolean>, hasUI = true): never {
  return {
    hasUI,
    ui: {
      confirm: async (_title: string, _message: string, _dialog?: unknown) => confirm(),
    },
  } as unknown as never;
}

function tool(w: World, options: Parameters<typeof context>[1] = {}) {
  return createSessionSpawnTool(() => context(w, options));
}

async function run(
  w: World,
  args: Record<string, unknown>,
  options: Parameters<typeof context>[1] = {},
): Promise<{ readonly isError: boolean; readonly details: Record<string, unknown>; readonly text: string }> {
  const definition = tool(w, options);
  const outcome = await definition.execute(
    'spawn-call',
    args as never,
    undefined,
    undefined,
    fakeCtx(options.confirm ?? (async () => true), options.hasUI ?? true),
  );
  const first = outcome.content[0];
  return {
    isError: outcome.isError === true,
    details: outcome.details as Record<string, unknown>,
    text: first?.type === 'text' ? first.text : '',
  };
}

function createDirectTask(
  w: World,
  options: { readonly id: string; readonly projectId?: string; readonly chiefSessionId?: string; readonly backlogIds?: readonly string[]; readonly type?: 'read' | 'write'; readonly workKind?: 'design' | 'implement' },
): void {
  const projectId = options.projectId ?? 'p-1';
  const chiefSessionId = options.chiefSessionId ?? 'c-1';
  const type = options.type ?? 'read';
  w.store.createTask({
    id: options.id,
    projectId,
    chiefSessionId,
    ownerEpoch: 1,
    type,
    workKind: options.workKind ?? (type === 'read' ? 'investigate' : 'implement'),
    requiresTest: false,
    goal: `goal ${options.id}`,
    scope: `scope ${options.id}`,
    acceptanceRefs: [],
    basisRefs: [],
    planRef: { storage: 'server', path: join(w.root, 'work', options.id, 'plan.md'), sha256: options.id },
    authorizationRefs: [],
    sourceInputId: 'i-run',
    ...(options.backlogIds === undefined ? {} : { backlogIds: options.backlogIds }),
  });
}

function plan(): string {
  return '# plan\n\n## 验收\n- observable result\nVerification profile: visual\n';
}

describe('session spawn', () => {
  it('creates two independent chief sessions and user inputs in one batch', async () => {
    const w = world();
    const spawned: unknown[] = [];
    const result = await run(
      w,
      { op: 'spawn', targets: [target('B-1'), target('B-2')] },
      { onSpawned: (sessions) => spawned.push(...sessions) },
    );

    expect(result.isError).toBe(false);
    expect(result.details['created']).toBe(true);
    expect(result.details['watchJobId']).toBeTypeOf('string');
    expect(w.store.getScheduledJob(String(result.details['watchJobId']))).toMatchObject({
      kind: 'parallel_watch',
      status: 'active',
    });
    expect((result.details['sessions'] as unknown[]).length).toBe(2);
    expect(spawned.length).toBe(2);
    expect(w.store.listSessions().map((session) => session.id)).toEqual(
      expect.arrayContaining(['c-1', ...(result.details['sessions'] as Array<{ sessionId: string }>).map((entry) => entry.sessionId)]),
    );
    expect(w.store.listSessions()).toHaveLength(3);
    for (const entry of result.details['sessions'] as Array<{ sessionId: string; inputId: string; title: string }>) {
      const session = w.store.getSession(entry.sessionId);
      expect(session?.roleId).toBe('chief');
      expect(session?.currentTaskId).toBeNull();
      expect(session?.title).toBe(entry.title);
      const inputs = w.store.listInputs(entry.sessionId);
      expect(inputs).toHaveLength(1);
      expect(inputs[0]?.kind).toBe('user');
      expect(inputs[0]?.inputId).toBe(entry.inputId);
      expect(inputs[0]?.sourceKey).toContain('spawn:q-1');
      expect(inputs[0]?.payload).toContain('q-1');
    }
    expect(w.store.listInputs('c-1')).toHaveLength(0);
  });

  it('cancels without creating a session, input or receipt', async () => {
    const w = world();
    let confirms = 0;
    const result = await run(
      w,
      { op: 'spawn', targets: [target('B-1')] },
      { confirm: async () => { confirms += 1; return false; } },
    );

    expect(result.isError).toBe(true);
    expect(result.details['code']).toBe('CANCELLED');
    expect(confirms).toBe(1);
    expect(w.store.listSessions()).toHaveLength(1);
    expect(w.store.listInputs('c-1')).toHaveLength(0);
    expect(w.store.listScheduledJobs()).toHaveLength(0);
    expect(w.store.getRequestReceipt('spawn:i-run')).toBeUndefined();
  });

  it('returns the existing batch on a retry without a second confirmation', async () => {
    const w = world();
    let confirms = 0;
    const options = { confirm: async (): Promise<boolean> => { confirms += 1; return true; } };
    const first = await run(w, { op: 'spawn', targets: [target('B-1')] }, options);
    const second = await run(w, { op: 'spawn', targets: [target('B-1')] }, options);

    expect(first.isError).toBe(false);
    expect(first.details['created']).toBe(true);
    expect(second.isError).toBe(false);
    expect(second.details['created']).toBe(false);
    expect(second.details['replayed']).toBe(true);
    expect(second.details['watchJobId']).toBe(first.details['watchJobId']);
    expect(confirms).toBe(1);
    expect(w.store.listInputs('c-1')).toHaveLength(0);
    expect(w.store.listSessions()).toHaveLength(2);
  });

  it('rejects more than two targets, a busy source, MCP and no UI before the dialog', async () => {
    const w = world();
    let confirms = 0;
    const confirm = async (): Promise<boolean> => { confirms += 1; return true; };
    const tooMany = await run(w, { op: 'spawn', targets: [target('B-1'), target('B-2'), target('B-3')] }, { confirm });
    expect(tooMany.details['code']).toBe('INVALID_ARGUMENT');
    expect(confirms).toBe(0);

    createDirectTask(w, { id: 't-busy', backlogIds: ['B-1'], type: 'write' });
    const busy = await run(w, { op: 'spawn', targets: [target('B-2')] }, { confirm });
    expect(busy.details['code']).toBe('WORKSPACE_BUSY');
    expect(confirms).toBe(0);

    w.store.createSession({ id: 'c-mcp', projectId: 'p-1', roleId: 'chief', cwd: w.cwd, channel: 'mcp' });
    const mcp = await run(w, { op: 'spawn', targets: [target('B-2')] }, { confirm, sessionId: 'c-mcp' });
    expect(mcp.details['code']).toBe('FORBIDDEN');
    expect(confirms).toBe(0);

    const noUi = await run(w, { op: 'spawn', targets: [target('B-2')] }, { confirm, hasUI: false });
    expect(noUi.details['code']).toBe('UI_UNAVAILABLE');
    expect(confirms).toBe(0);
  });

  it('rejects a closed or already claimed target before the dialog', async () => {
    const w = world();
    let confirms = 0;
    const confirm = async (): Promise<boolean> => { confirms += 1; return true; };
    const closed = await run(w, { op: 'spawn', targets: [target('B-3')] }, { confirm });
    expect(closed.details['code']).toBe('INVALID_ARGUMENT');
    expect(confirms).toBe(0);
    w.store.createSession({ id: 'c-2', projectId: 'p-1', roleId: 'chief', cwd: w.cwd });
    createDirectTask(w, { id: 't-claimed', chiefSessionId: 'c-2', backlogIds: ['B-1'], type: 'write' });
    const claimed = await run(w, { op: 'spawn', targets: [target('B-1')] }, { confirm });
    expect(claimed.details['code']).toBe('TASK_BUSY');
    expect(confirms).toBe(0);

    const notReady = await run(w, { op: 'spawn', targets: [target('B-4')] }, { confirm });
    expect(notReady.details['code']).toBe('INVALID_ARGUMENT');
    w.store.createSession({ id: 'c-3', projectId: 'p-1', roleId: 'chief', cwd: w.cwd });
    createDirectTask(w, { id: 't-design', chiefSessionId: 'c-3', type: 'write', workKind: 'design' });
    const design = await run(w, { op: 'spawn', targets: [target('B-5')] }, { confirm });
    expect(design.details['code']).toBe('DESIGN_NOT_READY');
    expect(confirms).toBe(0);
  });

  it('requires a usable Git base for two targets but not for a single non-Git target', async () => {
    const noGit = world({ git: false });
    let confirms = 0;
    const confirm = async (): Promise<boolean> => { confirms += 1; return true; };
    const two = await run(noGit, { op: 'spawn', targets: [target('B-1'), target('B-2')] }, { confirm });
    expect(two.details['code']).toBe('WORKSPACE_UNSUPPORTED');
    expect(confirms).toBe(0);

    const one = await run(noGit, { op: 'spawn', targets: [target('B-1')] }, { confirm });
    expect(one.isError).toBe(false);
    expect(confirms).toBe(1);
  });

  it('rechecks after confirmation and never creates a half batch', async () => {
    const w = world();
    const result = await run(
      w,
      { op: 'spawn', targets: [target('B-1')] },
      {
        confirm: async () => {
          createDirectTask(w, { id: 't-race', type: 'read' });
          return true;
        },
      },
    );
    expect(result.isError).toBe(true);
    expect(result.details['code']).toBe('WORKSPACE_BUSY');
    expect(w.store.listSessions()).toHaveLength(1);
    expect(w.store.listInputs('c-1')).toHaveLength(0);
  });

  it('replays the same batch and does not create duplicates', async () => {
    const w = world();
    const params: SpawnChiefSessionsParams = {
      projectId: 'p-1',
      sourceSessionId: 'c-1',
      sourceInputId: 'i-run',
      confirmationInteractionId: 'q-1',
      requestKey: 'spawn:replay',
      targets: [
        { backlogId: 'B-1', title: 'one', goal: 'one', scopeSummary: 'one', instruction: 'one' },
        { backlogId: 'B-2', title: 'two', goal: 'two', scopeSummary: 'two', instruction: 'two' },
      ],
    };
    const first = w.store.spawnChiefSessions(params);
    const second = w.store.spawnChiefSessions(params);
    const third = w.store.spawnChiefSessions({
      ...params,
      confirmationInteractionId: 'q-2',
      targets: params.targets.map((entry) => ({ ...entry, instruction: 'a different confirmation text' })),
    });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(third.created).toBe(false);
    expect(second.sessions).toEqual(first.sessions);
    expect(third.sessions).toEqual(first.sessions);
    expect(w.store.listSessions()).toHaveLength(3);
    expect(w.store.getRequestReceipt('spawn:replay')?.status).toBe('committed');
    let conflict: unknown;
    try {
      w.store.spawnChiefSessions({ ...params, targets: [params.targets[0] as (typeof params.targets)[number]] });
    } catch (error) {
      conflict = error;
    }
    expect(conflict).toMatchObject({ code: 'REQUEST_CONFLICT' });
  });

  it('rolls back session and input rows when a later batch write fails', () => {
    let armed = false;
    let calls = 0;
    const w = world({
      now: () => {
        if (armed) {
          calls += 1;
          if (calls === 5) throw new Error('injected batch failure');
        }
        return '2026-12-02T00:00:00.000Z';
      },
    });
    armed = true;
    expect(() =>
      w.store.spawnChiefSessions({
        projectId: 'p-1',
        sourceSessionId: 'c-1',
        sourceInputId: 'i-run',
        confirmationInteractionId: 'q-1',
        requestKey: 'spawn:atomic',
        targets: [
          { backlogId: 'B-1', title: 'one', goal: 'one', scopeSummary: 'one', instruction: 'one' },
          { backlogId: 'B-2', title: 'two', goal: 'two', scopeSummary: 'two', instruction: 'two' },
        ],
      }),
    ).toThrow('injected batch failure');
    expect(w.store.listSessions()).toHaveLength(1);
    expect(w.store.listInputs('c-1')).toHaveLength(0);
    expect(w.store.listScheduledJobs()).toHaveLength(0);
    expect(w.store.getRequestReceipt('spawn:atomic')).toBeUndefined();
  });

  it('rolls back the scheduled watch when the batch receipt write fails after job creation', () => {
    const w = world();
    const original = w.store.createScheduledJob.bind(w.store);
    const spy = vi.spyOn(w.store, 'createScheduledJob').mockImplementation((params) => {
      original(params);
      throw new Error('injected failure after watch job');
    });
    expect(() =>
      w.store.spawnChiefSessions({
        projectId: 'p-1',
        sourceSessionId: 'c-1',
        sourceInputId: 'i-run',
        confirmationInteractionId: 'q-1',
        requestKey: 'spawn:after-job',
        targets: [
          { backlogId: 'B-1', title: 'one', goal: 'one', scopeSummary: 'one', instruction: 'one' },
          { backlogId: 'B-2', title: 'two', goal: 'two', scopeSummary: 'two', instruction: 'two' },
        ],
      }),
    ).toThrow('injected failure after watch job');
    spy.mockRestore();
    expect(w.store.listSessions()).toHaveLength(1);
    expect(w.store.listInputs('c-1')).toHaveLength(0);
    expect(w.store.listScheduledJobs()).toHaveLength(0);
    expect(w.store.getRequestReceipt('spawn:after-job')).toBeUndefined();
  });

  it('makes the first spawned input a valid task authorization', async () => {
    const w = world();
    const result = await run(w, { op: 'spawn', targets: [target('B-1')] });
    expect(result.isError).toBe(false);
    const spawned = (result.details['sessions'] as Array<{ sessionId: string; inputId: string }>)[0];
    expect(spawned).toBeDefined();
    if (spawned === undefined) return;

    const taskTool = createTaskTool(
      (): TaskToolContext => ({
        store: w.store,
        sessionId: spawned.sessionId,
        projectId: 'p-1',
        cwd: w.cwd,
        roleId: 'chief',
        inputId: spawned.inputId,
        serverWorkDir: join(w.root, 'work'),
      }),
      { chief: true },
    );
    const created = await taskTool.execute('create-from-spawn', {
      op: 'create',
      type: 'write',
      workKind: 'implement',
      goal: '实施 B-1',
      scope: 'B-1',
      planMarkdown: plan(),
      backlogIds: ['B-1'],
      requiresTest: false,
      verificationProfile: 'visual',
    });
    expect(created.isError).toBe(false);
    expect(created.details['taskId']).toBeTypeOf('string');
  });

  it('lists only open Tasks in the current project with chief titles', async () => {
    const w = world();
    createDirectTask(w, { id: 't-open' });
    w.store.createProject({ id: 'p-2', realPath: join(w.root, 'other') });
    w.store.createSession({ id: 'c-2', projectId: 'p-2', roleId: 'chief', cwd: join(w.root, 'other') });
    createDirectTask(w, { id: 't-other', projectId: 'p-2', chiefSessionId: 'c-2' });

    const taskTool = createTaskTool(
      (): TaskToolContext => ({
        store: w.store,
        sessionId: 'c-1',
        projectId: 'p-1',
        cwd: w.cwd,
        roleId: 'chief',
        inputId: 'i-run',
        serverWorkDir: join(w.root, 'work'),
      }),
      { chief: true },
    );
    const listed = await taskTool.execute('list-tasks', { op: 'list' });
    expect(listed.isError).toBe(false);
    const tasks = listed.details['tasks'] as Array<Record<string, unknown>>;
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.['taskId']).toBe('t-open');
    expect(tasks[0]?.['goal']).toBe('goal t-open');
    expect(tasks[0]?.['chiefTitle']).toBe('Chief One');
    expect(tasks[0]?.['revision']).toBeUndefined();

    const specialist = createTaskTool(
      (): TaskToolContext => ({
        store: w.store,
        sessionId: 'c-1',
        projectId: 'p-1',
        cwd: w.cwd,
        roleId: 'developer',
        inputId: 'i-run',
        serverWorkDir: join(w.root, 'work'),
      }),
      { chief: false },
    );
    const refused = await specialist.execute('specialist-list', { op: 'list' });
    expect(refused.isError).toBe(true);
    expect(refused.details['code']).toBe('INVALID_ARGUMENT');
  });
});
