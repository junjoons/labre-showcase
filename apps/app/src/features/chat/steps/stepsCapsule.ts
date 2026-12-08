// D-548 위쪽 오른쪽 캡슐('작업 중'·'확인 필요') 상태 계산(순수, 화면 없음).
// 한 일 묶음(steps)의 막힘('확인 필요')이 최우선이고, 아니면 돌고 있는 작업(tasks)이나 진행·기다림 한 일('작업 중').
import type { LiveItem } from '../liveModel';

export interface StepsCapsuleState {
  kind: 'none' | 'working' | 'check';
  tone: 'chg' | 'chk' | null;
  targetId: string | null;
}

export type CapsuleState =
  | { kind: 'none'; tone: null; taskId: null; targetId: null }
  | { kind: 'working'; tone: null; taskId: string; targetId: null }
  | { kind: 'working'; tone: null; taskId: null; targetId: string | null }
  | { kind: 'check'; tone: 'chg' | 'chk' | null; taskId: null; targetId: string | null };

/**
 * 목록의 'steps' 행에서 캡슐 상태를 뽑는다.
 * 막힌(blocked) 행이 있으면 가장 최근 막힘의 tone·id로 'check', 없고 running·waiting이 있으면 가장 최근 행으로 'working', 둘 다 아니면 'none'.
 */
export function stepsCapsule(items: LiveItem[]): StepsCapsuleState {
  let workingId: string | null = null;
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]!;
    if (item.kind !== 'steps') continue;
    const { status, tone } = item.view;
    if (status === 'blocked') {
      return { kind: 'check', tone, targetId: item.id };
    }
    if (workingId === null && (status === 'running' || status === 'waiting')) {
      workingId = item.id;
    }
  }
  if (workingId !== null) {
    return { kind: 'working', tone: null, targetId: workingId };
  }
  return { kind: 'none', tone: null, targetId: null };
}

/**
 * 한 일 상태와 기존 activeTaskId(tasks 표)를 합친다.
 * check가 최우선(targetId 스크롤). 아니면 runningTaskId(기존 라이브 뷰) 또는 working(targetId 스크롤), 그 밖 none.
 */
export function combineCapsule(
  stepsResult: StepsCapsuleState,
  runningTaskId: string | null,
): CapsuleState {
  if (stepsResult.kind === 'check') {
    return { kind: 'check', tone: stepsResult.tone, taskId: null, targetId: stepsResult.targetId };
  }
  if (runningTaskId) {
    return { kind: 'working', tone: null, taskId: runningTaskId, targetId: null };
  }
  if (stepsResult.kind === 'working') {
    return { kind: 'working', tone: null, taskId: null, targetId: stepsResult.targetId };
  }
  return { kind: 'none', tone: null, taskId: null, targetId: null };
}
