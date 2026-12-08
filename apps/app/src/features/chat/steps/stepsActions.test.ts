import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { taskCardView } from '../cards/taskCardModel';
import { QA_TASK_SNAPSHOTS } from '../cards/qaTaskScene';
import {
  buildLive,
  stepsRunningTask,
  taskActionsVisible,
  taskStatusLine,
  type LiveInput,
} from '../liveModel';
import type { StepLine, StepsView } from './stepsModel';
import { OPEN_LIVE_LABEL_KEY, stepsActions } from './stepsActions';
import { STEP_COLORS, STEP_HEAD, STEP_LINE, STEP_LINE_ACTION } from './stepTokens';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

const line = (key: string, labelKey: string): StepLine => ({
  key,
  rowKind: 'tool',
  icon: 'globe',
  labelText: labelKey === 'browser_open' ? '브라우저로 열기' : '학교 로그인',
  state: 'ok',
  counted: true,
  labelKey,
  a11y: key,
});

const viewWith = (lines: StepLine[], taskIds: string[] = ['t1']): StepsView => ({
  workRef: 'm:00000000-0000-4000-8000-000000000001',
  status: 'running',
  tone: null,
  head: { iconKind: 'spinner', toolCount: lines.length, startedAtMs: 0, endedAtMs: null },
  lines,
  defaultOpen: true,
  taskIds,
  a11yHead: '라브레가 한 일',
});

describe('stepsActions: taskCardView 동치 표(AC2·AC3)', () => {
  const view = viewWith([line('tool-1', 'request_login'), line('tool-2', 'browser_open')]);

  const cases: ReadonlyArray<{
    name: string;
    stalled: boolean;
    live: boolean;
    docked: { taskId: string | null } | null;
    hasOpenLive: boolean;
    hasStop: boolean;
  }> = [
    {
      name: '진행 중 작업, onOpenLive 없음, onStop 있음',
      stalled: false,
      live: false,
      docked: null,
      hasOpenLive: false,
      hasStop: true,
    },
    {
      name: '넘겨받기 없는 작업, onOpenLive 있음, onStop 있음',
      stalled: false,
      live: false,
      docked: null,
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: '살아 있는 넘겨받기 카드 있음(live=true): 보기 숨기고 중지 유지',
      stalled: false,
      live: true,
      docked: null,
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: '같은 작업의 승인이 입력창 위에 도킹됨(actions=false): 둘 다 숨김',
      stalled: false,
      live: false,
      docked: { taskId: 't1' },
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: '작업 id 없는 승인이 도킹됨(actions=false): 둘 다 숨김',
      stalled: false,
      live: false,
      docked: { taskId: null },
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: '다른 작업의 승인이 도킹됨(actions=true): 둘 다 보임',
      stalled: false,
      live: false,
      docked: { taskId: 't2' },
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: '멈춘 작업(stalled=true, line=null), onOpenLive 없음: 둘 다 숨김',
      stalled: true,
      live: false,
      docked: null,
      hasOpenLive: false,
      hasStop: true,
    },
    {
      name: '멈춘 작업(stalled=true, line=null), onOpenLive 있음: 둘 다 숨김',
      stalled: true,
      live: false,
      docked: null,
      hasOpenLive: true,
      hasStop: true,
    },
    {
      name: 'onStop 없음, onOpenLive 있음',
      stalled: false,
      live: false,
      docked: null,
      hasOpenLive: true,
      hasStop: false,
    },
    {
      name: 'onStop 없음, onOpenLive 없음',
      stalled: false,
      live: false,
      docked: null,
      hasOpenLive: false,
      hasStop: false,
    },
  ];

  for (const c of cases) {
    it(c.name, () => {
      const legacy = taskCardView({
        line: taskStatusLine(c.stalled, c.live),
        actions: taskActionsVisible('t1', c.docked, c.stalled),
        hasOpenLive: c.hasOpenLive,
        handoffLive: c.live,
        hasStop: c.hasStop,
      });
      const next = stepsActions({
        view,
        task: 't1',
        docked: c.docked,
        stalled: c.stalled,
        live: c.live,
        hasOpenLive: c.hasOpenLive,
        hasStop: c.hasStop,
      });
      expect(next.showStop).toBe(legacy.showStop);
      expect(next.showOpenLive).toBe(legacy.showOpenLive);
      expect(next.openLiveLineKey).toBe(legacy.showOpenLive ? 'tool-2' : null);
    });
  }

  it('묶음에 돌고 있는 작업이 없으면(task=null) showStop·showOpenLive 모두 false', () => {
    expect(
      stepsActions({
        view,
        task: null,
        docked: null,
        stalled: false,
        live: false,
        hasOpenLive: true,
        hasStop: true,
      }),
    ).toEqual({ showStop: false, showOpenLive: false, openLiveLineKey: null });
  });

  it('openLiveLineKey는 labelKey가 browser_open인 마지막 줄의 key, 없으면 null', () => {
    expect(OPEN_LIVE_LABEL_KEY).toBe('browser_open');
    const multi = viewWith([
      line('tool-1', 'request_login'),
      line('tool-2', 'browser_open'),
      line('tool-3', 'read_lms'),
      line('tool-4', 'browser_open'),
    ]);
    expect(
      stepsActions({
        view: multi,
        task: 't1',
        docked: null,
        stalled: false,
        live: false,
        hasOpenLive: true,
        hasStop: true,
      }),
    ).toEqual({ showStop: true, showOpenLive: true, openLiveLineKey: 'tool-4' });

    const none = viewWith([line('tool-1', 'request_login'), line('tool-2', 'read_lms')]);
    expect(
      stepsActions({
        view: none,
        task: 't1',
        docked: null,
        stalled: false,
        live: false,
        hasOpenLive: true,
        hasStop: true,
      }),
    ).toEqual({ showStop: true, showOpenLive: true, openLiveLineKey: null });
  });
});

describe('stepsRunningTask(묶음의 돌고 있는 가장 최근 작업)', () => {
  const NOW = Date.parse('2026-03-04T01:10:00Z');
  const snap = (over: Partial<LiveInput> = {}): LiveInput => ({
    messages: [],
    tasks: [],
    approvals: [],
    ...over,
  });

  it('view.taskIds 중 tasks 표에서 taskRunning인 가장 최근 작업을 고른다', () => {
    const s = snap({
      tasks: [
        { id: 't1', goal: '먼저', status: 'running', created_at: '2026-03-04T01:00:00Z' },
        { id: 't2', goal: '나중', status: 'running', created_at: '2026-03-04T01:05:00Z' },
        { id: 't3', goal: '끝남', status: 'done', created_at: '2026-03-04T01:08:00Z' },
      ],
    });
    expect(stepsRunningTask(s, ['t3', 't1', 't2'], NOW)?.id).toBe('t2');
  });

  it('돌고 있는 작업이 없거나 멈춘 작업뿐이면 null', () => {
    const parked = snap({
      tasks: [
        { id: 't1', goal: '멈춤', status: 'waiting_human', created_at: '2026-03-04T01:00:00Z' },
      ],
      approvals: [
        {
          id: 'h1',
          task_id: 't1',
          tier: 'human',
          action: 'handoff',
          summary: '직접 필요',
          status: 'pending',
          phase: 'parked',
          deadline_at: '2026-03-04T01:05:00Z',
        },
      ],
    });
    expect(stepsRunningTask(parked, ['t1'], NOW)).toBeNull();
    expect(stepsRunningTask(snap(), ['t1'], NOW)).toBeNull();
    expect(stepsRunningTask(snap(), [], NOW)).toBeNull();
  });
});

describe('확정 시안 안 A 값 표 고정(AC9)', () => {
  it('중지·보기 글자 버튼 값 표와 눌리는 자리 44 이상', () => {
    expect(STEP_COLORS.light.accentText).toBe('#0B6A51');
    expect(STEP_COLORS.dark.accentText).toBe('#5EDDB2');
    expect(STEP_HEAD.stop).toEqual({
      height: 36,
      padH: 4,
      size: 15,
      weight: '600',
      leading: 20,
      hit: { top: 4, bottom: 4, left: 8, right: 8 },
      pressedOpacity: 0.7,
    });
    expect(
      STEP_HEAD.stop.height + STEP_HEAD.stop.hit.top + STEP_HEAD.stop.hit.bottom,
    ).toBeGreaterThanOrEqual(44);

    expect(STEP_LINE_ACTION).toEqual({
      height: 36,
      padH: 4,
      size: 15,
      weight: '600',
      leading: 20,
      hit: { top: 4, bottom: 4, left: 8, right: 8 },
      pressedOpacity: 0.7,
    });
    expect(
      STEP_LINE_ACTION.height + STEP_LINE_ACTION.hit.top + STEP_LINE_ACTION.hit.bottom,
    ).toBeGreaterThanOrEqual(44);

    expect(STEP_HEAD).toMatchObject({ height: 36, iconCell: 20, size: 15, weight: '600' });
    expect(STEP_LINE).toMatchObject({ minHeight: 36, icon: 16 });
  });

  it('LiveRow·StepsFold·StepLine·StepsHead 연결 확인(중지는 펼침과 분리, 보기 버튼은 STEP_LINE_ACTION)', () => {
    const liveRow = read('../LiveRow.tsx');
    expect(liveRow).toContain('stepsActions');
    expect(liveRow).toContain('cancelTask');
    expect(liveRow).toContain('openLive');

    const fold = read('./StepsFold.tsx');
    expect(fold).toContain('openLiveLineKey');
    expect(fold).toContain('onOpenLive');
    expect(fold).toContain("label: '보기'");

    const stepLine = read('./StepLine.tsx');
    expect(stepLine).toContain('STEP_LINE_ACTION');
    expect(stepLine).toContain("right?.kind === 'action'");

    // 머리 줄 안에서 '중지' Pressable은 펼침 Pressable의 자식이 아니라 형제라 눌러도 펼침이 안 바뀐다.
    const head = read('./StepsHead.tsx');
    const toggleEnd = head.indexOf('</Pressable>');
    const stopPress = head.indexOf('onPress={onStop}');
    expect(toggleEnd).toBeGreaterThan(-1);
    expect(stopPress).toBeGreaterThan(toggleEnd);
  });
});

describe('QA 장면: qaTaskScene(AC7)', () => {
  it('기존 5개 장면(taskLogin·taskStage·taskSlow·taskWaiting·taskBlocked)은 발걸음 행 없이 TaskCard 그대로', () => {
    const expectedStages: Record<string, string> = {
      taskLogin: 'login',
      taskStage: 'reading_fresh',
      taskSlow: 'browser',
      taskWaiting: 'waiting_student',
      taskBlocked: 'blocked',
    };
    for (const [name, stage] of Object.entries(expectedStages)) {
      const s = QA_TASK_SNAPSHOTS[name];
      expect(s, name).toBeDefined();
      expect(s!.workSteps, name).toBeUndefined();
      expect(s!.tasks).toHaveLength(1);
      expect(s!.tasks[0]!.stage).toBe(stage);
      const items = buildLive(s!);
      expect(
        items.some((i) => i.kind === 'task'),
        name,
      ).toBe(true);
      expect(
        items.some((i) => i.kind === 'steps'),
        name,
      ).toBe(false);
    }
  });

  it('taskSteps 장면은 돌고 있는 작업 + 발걸음 행(browser_open 포함)으로 task 행 대신 steps 행을 만든다', () => {
    const s = QA_TASK_SNAPSHOTS.taskSteps;
    expect(s).toBeDefined();
    expect(s!.tasks).toHaveLength(1);
    expect(s!.tasks[0]!.status).toBe('running');
    expect(s!.workSteps?.some((r) => r.kind === 'tool_call' && r.label === 'browser_open')).toBe(
      true,
    );
    expect(s!.workSteps?.some((r) => r.kind === 'wait')).toBe(true);

    const items = buildLive(s!);
    expect(items.some((i) => i.kind === 'task')).toBe(false);
    const stepsItem = items.find((i) => i.kind === 'steps');
    expect(stepsItem?.kind).toBe('steps');
    if (stepsItem?.kind === 'steps') {
      expect(stepsItem.task).toEqual({
        taskId: s!.tasks[0]!.id,
        live: false,
        stalled: false,
      });
      const act = stepsActions({
        view: stepsItem.view,
        task: stepsItem.task?.taskId ?? null,
        docked: null,
        stalled: stepsItem.task?.stalled ?? false,
        live: stepsItem.task?.live ?? false,
        hasOpenLive: true,
        hasStop: true,
      });
      expect(act.showStop).toBe(true);
    }
  });
});
