import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { StepsStatus } from './stepsModel';
import {
  completeFoldDelayMs,
  foldPlan,
  newLineKeys,
  tickDelayMs,
  toggleSettleMs,
} from './stepsMotion';
import { STEP_MOTION } from './stepTokens';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

describe('newLineKeys', () => {
  it('처음 그리는 행은 빈 배열(이미 있는 줄을 한꺼번에 움직이지 않는다)', () => {
    expect(newLineKeys(null, ['a', 'b', 'c'])).toEqual([]);
  });
  it('한 줄이 늘면 그 키 하나', () => {
    expect(newLineKeys(['a', 'b'], ['a', 'b', 'c'])).toEqual(['c']);
  });
  it('같은 줄의 상태 변화(고리 → 체크)는 키가 같아서 새 줄이 아니다', () => {
    expect(newLineKeys(['a', 'b'], ['a', 'b'])).toEqual([]);
  });
  it('한꺼번에 여러 줄이 늘면 다음 목록의 순서대로', () => {
    expect(newLineKeys(['a'], ['a', 'b', 'c', 'd'])).toEqual(['b', 'c', 'd']);
    expect(newLineKeys(['b'], ['a', 'b', 'c'])).toEqual(['a', 'c']);
  });
  it('빈 목록에서 시작해 줄이 생기면 새 줄', () => {
    expect(newLineKeys([], ['a'])).toEqual(['a']);
  });
});

describe('foldPlan', () => {
  const seen = (
    prevStatus: StepsStatus,
    nextStatus: StepsStatus,
    userOpen: boolean | null = null,
  ) => foldPlan({ prevStatus, nextStatus, userOpen, wasSeen: true });

  it('진행 → 끝남(학생이 안 누름) = 체크 뒤 접힘', () => {
    expect(seen('running', 'done')).toEqual({
      open: true || false ? false : false,
      animate: 'complete',
    });
    expect(seen('waiting', 'done')).toEqual({ open: false, animate: 'complete' });
  });
  it('진행 → 끝남(학생이 펼쳐 둠) = 열린 채, 움직임 없음', () => {
    expect(seen('running', 'done', true)).toEqual({ open: true, animate: 'none' });
  });
  it('진행 → 끝남(학생이 접어 둠) = 접힌 채, 움직임 없음', () => {
    expect(seen('running', 'done', false)).toEqual({ open: false, animate: 'none' });
  });
  it('처음부터 끝남(오래된 일·다시 읽기) = 접힌 채 시작, 움직임 없음', () => {
    expect(
      foldPlan({ prevStatus: null, nextStatus: 'done', userOpen: null, wasSeen: false }),
    ).toEqual({
      open: false,
      animate: 'none',
    });
    expect(
      foldPlan({ prevStatus: 'done', nextStatus: 'done', userOpen: null, wasSeen: true }),
    ).toEqual({
      open: false,
      animate: 'none',
    });
  });
  it('처음부터 진행·기다림·막힘 = 펼친 채 시작', () => {
    for (const s of ['running', 'waiting', 'blocked'] as const) {
      expect(foldPlan({ prevStatus: null, nextStatus: s, userOpen: null, wasSeen: false })).toEqual(
        {
          open: true,
          animate: 'none',
        },
      );
    }
  });
  it('진행 → 막힘 = 펼침, 움직임 없음(막힘은 저절로 접지 않는다)', () => {
    expect(seen('running', 'blocked')).toEqual({ open: true, animate: 'none' });
    expect(seen('blocked', 'blocked')).toEqual({ open: true, animate: 'none' });
  });
  it('막힘 → 진행 = 펼친 채', () => {
    expect(seen('blocked', 'running')).toEqual({ open: true, animate: 'none' });
  });
  it('막힘에서 학생이 접어 둔 값이면 접힘 유지, 막힘이 풀려도 학생 값이 이긴다', () => {
    expect(seen('blocked', 'blocked', false)).toEqual({ open: false, animate: 'none' });
    expect(seen('blocked', 'running', false)).toEqual({ open: false, animate: 'none' });
  });
  it('끝남 → 다시 진행(새 차례 도착) = 펼침', () => {
    expect(seen('done', 'running')).toEqual({ open: true, animate: 'none' });
    expect(seen('done', 'waiting')).toEqual({ open: true, animate: 'none' });
  });
  it('중간에 멈춤으로 바뀌면 체크 없이 접힘, 멈춤 → 진행은 펼침', () => {
    expect(seen('running', 'stopped')).toEqual({ open: false, animate: 'fold' });
    expect(seen('stopped', 'running')).toEqual({ open: true, animate: 'none' });
  });
  it('보지 못한 행(wasSeen false)은 어떤 상태로 와도 움직이지 않는다', () => {
    expect(
      foldPlan({ prevStatus: 'running', nextStatus: 'done', userOpen: null, wasSeen: false }),
    ).toEqual({
      open: false,
      animate: 'none',
    });
  });
  it('학생이 누른 값은 모든 조합에서 늘 이긴다', () => {
    const all: StepsStatus[] = ['running', 'waiting', 'blocked', 'done', 'stopped'];
    for (const prev of [null, ...all]) {
      for (const next of all) {
        for (const userOpen of [true, false]) {
          for (const wasSeen of [true, false]) {
            expect(foldPlan({ prevStatus: prev, nextStatus: next, userOpen, wasSeen })).toEqual({
              open: userOpen,
              animate: 'none',
            });
          }
        }
      }
    }
  });
  it('막힘은 어떤 이전 상태에서도 저절로 접히지 않는다', () => {
    for (const prev of [null, 'running', 'waiting', 'blocked', 'done', 'stopped'] as const) {
      const plan = foldPlan({
        prevStatus: prev,
        nextStatus: 'blocked',
        userOpen: null,
        wasSeen: prev !== null,
      });
      expect(plan).toEqual({ open: true, animate: 'none' });
    }
  });
});

describe('tickDelayMs', () => {
  it('진행·기다림은 5초, 나머지는 null(시계를 멈춘다)', () => {
    expect(tickDelayMs('running')).toBe(5000);
    expect(tickDelayMs('waiting')).toBe(5000);
    expect(tickDelayMs('blocked')).toBeNull();
    expect(tickDelayMs('done')).toBeNull();
    expect(tickDelayMs('stopped')).toBeNull();
  });
});

describe('시간 값은 STEP_MOTION에서 온다', () => {
  it('끝남 뒤 접기 시작까지 = 체크 0.22초 + 보여 줌 0.9초', () => {
    expect(completeFoldDelayMs()).toBe(220 + 900);
  });
  it('누른 뒤 자리 잡는 시간 = 펼침 0.32초와 접힘 0.34초 중 긴 쪽', () => {
    expect(toggleSettleMs()).toBe(340);
    expect(toggleSettleMs()).toBe(
      Math.max(STEP_MOTION.expand.durationMs, STEP_MOTION.finish.collapseMs),
    );
  });
});

describe('소스 글 검사: 값은 stepTokens에서만', () => {
  it('StepsFold.tsx에 시간·곡선 리터럴이 없다', () => {
    const src = read('./StepsFold.tsx');
    expect(src).not.toMatch(/(duration|delay)\w*\s*:\s*\d/i);
    expect(src).not.toMatch(/withTiming\([^)]*\b\d{2,}\b/);
    expect(src).not.toMatch(/Easing\./);
    expect(src).not.toMatch(/bezier|cubic/i);
    expect(src).not.toMatch(/setTimeout\([^)]*,\s*\d/);
    expect(src).not.toMatch(/setInterval\([^)]*,\s*\d/);
    expect(src).toContain('STEP_MOTION');
  });
  it('StepLine·StepsHead·StepIconSwap도 시간·곡선 숫자를 직접 쓰지 않는다', () => {
    for (const f of ['./StepLine.tsx', './StepsHead.tsx', './StepIconSwap.tsx']) {
      const src = read(f);
      expect(src, f).not.toMatch(/(duration|delay)\w*\s*:\s*\d/i);
      expect(src, f).not.toMatch(/\.(duration|delay)\(\s*\d/);
      expect(src, f).not.toMatch(/bezier\(\s*\d/);
    }
  });
  it('줄에는 모델 글·도구 인자·결과 글을 받는 칸이 없다(StepLineValue의 칸은 닫힌 글만)', () => {
    const src = read('./StepLine.tsx');
    const body = /export interface StepLineValue \{[\s\S]*?\n\}/.exec(src)?.[0] ?? '';
    expect(body).not.toBe('');
    expect(body).not.toMatch(
      /\b(args|input|output|result|content|thought|reasoning|studentId|login)\b/i,
    );
  });
});
