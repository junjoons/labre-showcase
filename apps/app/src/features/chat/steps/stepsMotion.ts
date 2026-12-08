// D-547 '라브레가 한 일' 움직임의 판단(순수, 화면 없음). 화면은 이 결과대로만 움직인다.
// 시간·곡선 값은 stepTokens의 STEP_MOTION이 단일 출처고, 여기는 그 값을 더해 쓰기만 한다.
import { STEPS_TICK_MS } from './stepsFoldModel';
import type { StepsStatus } from './stepsModel';
import { STEP_MOTION } from './stepTokens';

/** 새로 생긴 줄의 key들(다음 목록의 순서). prevKeys가 null이면 처음 그리는 행이라 빈 배열: 이미 있는 줄을 한꺼번에 움직이지 않는다. */
export function newLineKeys(
  prevKeys: readonly string[] | null,
  nextKeys: readonly string[],
): string[] {
  if (prevKeys === null) return [];
  const had = new Set(prevKeys);
  return nextKeys.filter((k) => !had.has(k));
}

/** complete = 체크로 바뀐 뒤 보여 주고 접힘, fold = 체크 없이 접힘, none = 그대로. */
export type FoldAnimate = 'none' | 'complete' | 'fold';

export interface FoldPlanInput {
  /** 이 행이 앞서 그린 상태. 처음 그리면 null. */
  prevStatus: StepsStatus | null;
  nextStatus: StepsStatus;
  /** 학생이 머리 줄을 눌러 정한 값. 안 눌렀으면 null. */
  userOpen: boolean | null;
  /** 이 행이 앞서 한 번 그려진 적이 있는가(다시 그리기·목록 가상화로 처음 그리는 행이면 false). */
  wasSeen: boolean;
}

export interface FoldPlan {
  open: boolean;
  animate: FoldAnimate;
}

/** 진행·기다림·막힘은 펼친 채, 끝남·중간에 멈춤은 접힌 채가 기본(stepsModel의 defaultOpen과 같다). */
const autoOpen = (s: StepsStatus): boolean => s !== 'done' && s !== 'stopped';

/**
 * 열림과 움직임. 학생이 누른 값이 늘 이긴다. 막힘은 저절로 접지 않는다.
 * 보고 있던 진행·기다림·막힘이 끝남으로 바뀌면 complete(체크 → 보여 줌 → 접힘), 중간에 멈춤으로 바뀌면 fold.
 */
export function foldPlan(a: FoldPlanInput): FoldPlan {
  if (a.userOpen !== null) return { open: a.userOpen, animate: 'none' };
  const open = autoOpen(a.nextStatus);
  if (!a.wasSeen || a.prevStatus === null || !autoOpen(a.prevStatus)) {
    return { open, animate: 'none' };
  }
  if (a.nextStatus === 'done') return { open, animate: 'complete' };
  if (a.nextStatus === 'stopped') return { open, animate: 'fold' };
  return { open, animate: 'none' };
}

/** 머리 글 시계를 다시 그리는 간격. 진행·기다림만 5초, 끝났거나 멈췄으면 null(시계를 멈춘다). */
export function tickDelayMs(status: StepsStatus): number | null {
  return status === 'running' || status === 'waiting' ? STEPS_TICK_MS : null;
}

/** complete에서 접히기 시작할 때까지: 체크로 바뀌는 시간 + 보여 주는 시간. */
export const completeFoldDelayMs = (): number =>
  STEP_MOTION.finish.iconMs + STEP_MOTION.finish.holdMs;

/** 머리 줄을 누른 뒤 목록이 자리를 잡는 동안(펼침·접힘 중 긴 쪽). 이 동안만 누른 줄 위치를 붙든다. */
export const toggleSettleMs = (): number =>
  Math.max(STEP_MOTION.expand.durationMs, STEP_MOTION.finish.collapseMs);
