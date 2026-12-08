import { describe, expect, it } from 'vitest';
import { buildLive, type LiveItem } from '../liveModel';
import { stepsSnapshotAt } from './qaStepsScene';
import { combineCapsule, stepsCapsule, type StepsCapsuleState } from './stepsCapsule';
import type { StepsStatus, StepsView } from './stepsModel';

const stepsItem = (
  id: string,
  status: StepsStatus,
  tone: 'chg' | 'chk' | null = null,
): LiveItem => {
  const view: StepsView = {
    workRef: id.replace(/^steps:/, ''),
    status,
    tone,
    head: {
      iconKind:
        status === 'done'
          ? 'check'
          : status === 'stopped'
            ? 'stopped'
            : status === 'blocked'
              ? 'pause'
              : 'spinner',
      toolCount: 1,
      startedAtMs: 1000,
      endedAtMs: status === 'done' || status === 'stopped' ? 2000 : null,
    },
    lines: [],
    defaultOpen: status !== 'done' && status !== 'stopped',
    taskIds: [],
    a11yHead: '라브레가 한 일 1건',
  };
  return { id, kind: 'steps', workRef: view.workRef, view, taskId: null };
};

const bubble = (id: string): LiveItem => ({ id, kind: 'labre', text: '안내' });

describe('stepsCapsule(한 일 묶음 → 위쪽 캡슐 상태)', () => {
  it('행이 없거나 steps가 아닌 행만 있으면 none', () => {
    expect(stepsCapsule([])).toEqual({ kind: 'none', tone: null, targetId: null });
    expect(stepsCapsule([bubble('m1'), { id: 't', kind: 'typing' }])).toEqual({
      kind: 'none',
      tone: null,
      targetId: null,
    });
  });

  it('끝남·중간에 멈춤만 있으면 none', () => {
    expect(stepsCapsule([stepsItem('steps:m:1', 'done')])).toEqual({
      kind: 'none',
      tone: null,
      targetId: null,
    });
    expect(stepsCapsule([stepsItem('steps:m:1', 'stopped')])).toEqual({
      kind: 'none',
      tone: null,
      targetId: null,
    });
    expect(
      stepsCapsule([stepsItem('steps:m:1', 'done'), stepsItem('steps:m:2', 'stopped')]),
    ).toEqual({ kind: 'none', tone: null, targetId: null });
  });

  it('진행 하나면 working과 그 행 id', () => {
    expect(stepsCapsule([bubble('m1'), stepsItem('steps:m:1', 'running')])).toEqual({
      kind: 'working',
      tone: null,
      targetId: 'steps:m:1',
    });
  });

  it('기다림이면 working과 그 행 id', () => {
    expect(stepsCapsule([stepsItem('steps:m:1', 'waiting')])).toEqual({
      kind: 'working',
      tone: null,
      targetId: 'steps:m:1',
    });
  });

  it('진행·기다림이 여럿이면 가장 최근 행의 id', () => {
    expect(
      stepsCapsule([
        stepsItem('steps:m:1', 'running'),
        stepsItem('steps:m:2', 'waiting'),
        stepsItem('steps:m:3', 'done'),
      ]),
    ).toEqual({ kind: 'working', tone: null, targetId: 'steps:m:2' });
  });

  it('막힘 하나(보라 chg)면 check·chg·id', () => {
    expect(stepsCapsule([stepsItem('steps:m:1', 'blocked', 'chg')])).toEqual({
      kind: 'check',
      tone: 'chg',
      targetId: 'steps:m:1',
    });
  });

  it('막힘 하나(노랑 chk)면 check·chk·id', () => {
    expect(stepsCapsule([stepsItem('steps:m:1', 'blocked', 'chk')])).toEqual({
      kind: 'check',
      tone: 'chk',
      targetId: 'steps:m:1',
    });
  });

  it('막힘이 둘이면 가장 최근 막힘의 tone과 id', () => {
    expect(
      stepsCapsule([
        stepsItem('steps:m:1', 'blocked', 'chg'),
        stepsItem('steps:m:2', 'blocked', 'chk'),
      ]),
    ).toEqual({ kind: 'check', tone: 'chk', targetId: 'steps:m:2' });
    expect(
      stepsCapsule([
        stepsItem('steps:m:1', 'blocked', 'chk'),
        stepsItem('steps:m:2', 'blocked', 'chg'),
      ]),
    ).toEqual({ kind: 'check', tone: 'chg', targetId: 'steps:m:2' });
  });

  it('막힘 뒤에 진행 중인 행이 있어도 막힘(check)이 이긴다', () => {
    expect(
      stepsCapsule([stepsItem('steps:m:1', 'blocked', 'chg'), stepsItem('steps:m:2', 'running')]),
    ).toEqual({ kind: 'check', tone: 'chg', targetId: 'steps:m:1' });
  });

  it('QA 장면 1~4(안 A 대조): 1·2 진행 중 working, 1·2 끝 none, 3 보라 check, 4 노랑 check', () => {
    expect(stepsCapsule(buildLive(stepsSnapshotAt(1, 10)))).toMatchObject({
      kind: 'working',
      tone: null,
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(1, 20)))).toMatchObject({
      kind: 'working',
      tone: null,
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(1, 'end')))).toEqual({
      kind: 'none',
      tone: null,
      targetId: null,
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(2, 5)))).toMatchObject({
      kind: 'working',
      tone: null,
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(2, 'end')))).toEqual({
      kind: 'none',
      tone: null,
      targetId: null,
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(3, 'end')))).toMatchObject({
      kind: 'check',
      tone: 'chg',
    });
    expect(stepsCapsule(buildLive(stepsSnapshotAt(4, 'end')))).toMatchObject({
      kind: 'check',
      tone: 'chk',
    });
  });
});

describe('combineCapsule(한 일 상태 + activeTaskId 합치기)', () => {
  const none: StepsCapsuleState = { kind: 'none', tone: null, targetId: null };
  const working: StepsCapsuleState = { kind: 'working', tone: null, targetId: 'steps:m:1' };
  const checkPurple: StepsCapsuleState = { kind: 'check', tone: 'chg', targetId: 'steps:m:2' };
  const checkYellow: StepsCapsuleState = { kind: 'check', tone: 'chk', targetId: 'steps:m:3' };

  it('막힘(check)은 돌고 있는 작업(runningTaskId)보다 우선하고 targetId로 스크롤한다', () => {
    expect(combineCapsule(checkPurple, 'task-1')).toEqual({
      kind: 'check',
      tone: 'chg',
      taskId: null,
      targetId: 'steps:m:2',
    });
    expect(combineCapsule(checkYellow, null)).toEqual({
      kind: 'check',
      tone: 'chk',
      taskId: null,
      targetId: 'steps:m:3',
    });
  });

  it('tasks 표의 돌고 있는 작업만 있으면 지금과 같은 working(라이브 뷰)', () => {
    expect(combineCapsule(none, 'task-1')).toEqual({
      kind: 'working',
      tone: null,
      taskId: 'task-1',
      targetId: null,
    });
  });

  it('steps working과 runningTaskId가 함께 있으면 라이브 뷰(기존 작업 중 동작 유지)', () => {
    expect(combineCapsule(working, 'task-1')).toEqual({
      kind: 'working',
      tone: null,
      taskId: 'task-1',
      targetId: null,
    });
  });

  it('runningTaskId 없이 steps만 working이면 그 행으로 스크롤', () => {
    expect(combineCapsule(working, null)).toEqual({
      kind: 'working',
      tone: null,
      taskId: null,
      targetId: 'steps:m:1',
    });
  });

  it('둘 다 없으면 none', () => {
    expect(combineCapsule(none, null)).toEqual({
      kind: 'none',
      tone: null,
      taskId: null,
      targetId: null,
    });
  });
});
