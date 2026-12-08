import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { groupWorkSteps } from '../../../data/supabase/workSteps';
import { qaStepsSeconds, stepsSnapshotAt, type QaStepsSceneNo } from './qaStepsScene';
import { buildStepsView, stepsHeadText, type StepLine, type StepsView } from './stepsModel';
import {
  STEPS_TICK_MS,
  stepHeadLook,
  stepLineLook,
  stepsTicking,
  type StepColorName,
} from './stepsFoldModel';
import { STEP_COLORS, stepLineColors } from './stepTokens';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

const line = (over: Partial<StepLine>): StepLine => ({
  key: 'k',
  rowKind: 'tool',
  icon: 'folder',
  labelText: '학교 정보 읽기',
  state: 'ok',
  counted: true,
  labelKey: 'read_lms',
  a11y: 'a',
  ...over,
});

const viewOf = (scene: QaStepsSceneNo, at: number | 'end'): StepsView => {
  const groups = groupWorkSteps(stepsSnapshotAt(scene, at).workSteps ?? []);
  return buildStepsView(groups[0]!);
};

describe('stepLineLook(시안 표)', () => {
  it('run = 도는 고리 + 이름표 fg 600', () => {
    expect(stepLineLook(line({ state: 'run', icon: 'spinner' }))).toEqual({
      icon: 'spinner',
      look: 'tool',
      iconColor: 'accentText',
      labelColor: 'fg',
      subColor: 'fg2',
      bold: true,
      right: 'none',
    });
  });
  it('ok(도구) = 아이콘 fg2 + 이름표 fg + 보조 fg2', () => {
    expect(stepLineLook(line({ right: '3건' }))).toEqual({
      icon: 'glyph',
      look: 'tool',
      iconColor: 'fg2',
      labelColor: 'fg',
      subColor: 'fg2',
      bold: false,
      right: 'text',
    });
  });
  it('ok(상태 줄) = 아이콘 fg3 + 이름표 fg2 + 보조 fg3', () => {
    expect(stepLineLook(line({ rowKind: 'state', icon: 'hourglass', right: '22초' }))).toEqual({
      icon: 'glyph',
      look: 'state',
      iconColor: 'fg3',
      labelColor: 'fg2',
      subColor: 'fg3',
      bold: false,
      right: 'text',
    });
  });
  it('fail = circle-x dsFg + 빨강 딱지', () => {
    expect(
      stepLineLook(
        line({ state: 'fail', icon: 'circle-x', tag: { text: '하지 못함', tone: 'ds' } }),
      ),
    ).toEqual({
      icon: 'glyph',
      look: 'fail',
      iconColor: 'dsFg',
      labelColor: 'fg',
      subColor: 'fg2',
      bold: false,
      right: 'tag',
    });
  });
  it('pending = 모두 fg3', () => {
    expect(stepLineLook(line({ state: 'pending', counted: false }))).toEqual({
      icon: 'glyph',
      look: 'dim',
      iconColor: 'fg3',
      labelColor: 'fg3',
      subColor: 'fg3',
      bold: false,
      right: 'none',
    });
  });
  it('wait = hourglass fg3 + 이름표 fg2·보조 fg3', () => {
    expect(
      stepLineLook(line({ rowKind: 'state', icon: 'hourglass', state: 'wait', subText: 'x' })),
    ).toMatchObject({
      icon: 'glyph',
      look: 'state',
      iconColor: 'fg3',
      labelColor: 'fg2',
      subColor: 'fg3',
      right: 'none',
    });
  });
  it('hold = 막힘 아이콘 + 이름표 fg + 딱지(보라 chg 또는 노랑 chk)', () => {
    const purple = stepLineLook(
      line({
        rowKind: 'state',
        icon: 'circle-pause',
        state: 'hold',
        tag: { text: '학교 로그인 필요', tone: 'chg' },
      }),
    );
    expect(purple).toMatchObject({
      look: 'blocked',
      iconColor: 'chgFg',
      labelColor: 'fg',
      right: 'tag',
    });
    const yellow = stepLineLook(
      line({
        rowKind: 'state',
        icon: 'shield',
        state: 'hold',
        tag: { text: '승인 필요', tone: 'chk' },
      }),
    );
    expect(yellow).toMatchObject({
      look: 'approval',
      iconColor: 'chkFg',
      labelColor: 'fg',
      right: 'tag',
    });
  });
  it('색 이름이 stepLineColors(StepLine 부품이 읽는 색)와 같다', () => {
    const states: StepLine['state'][] = ['run', 'ok', 'fail', 'pending', 'wait', 'hold'];
    for (const state of states) {
      for (const rowKind of ['tool', 'state'] as const) {
        for (const icon of ['folder', 'shield', 'circle-pause'] as const) {
          const l = stepLineLook(line({ state, rowKind, icon }));
          for (const scheme of ['light', 'dark'] as const) {
            const c = stepLineColors(scheme, l.look);
            const t = STEP_COLORS[scheme];
            const at = (n: StepColorName) => t[n];
            expect(c.label).toBe(at(l.labelColor));
            expect(c.sub).toBe(at(l.subColor));
            if (l.icon === 'glyph') expect(c.icon).toBe(at(l.iconColor));
          }
        }
      }
    }
  });
});

describe('stepHeadLook', () => {
  const base = (over: Partial<StepsView>): StepsView => ({
    ...viewOf(1, 'end'),
    ...over,
  });
  it('running·waiting = 고리(accentText)', () => {
    for (const status of ['running', 'waiting'] as const) {
      expect(stepHeadLook(base({ status }))).toEqual({
        iconKind: status,
        icon: 'spinner',
        color: 'accentText',
      });
    }
  });
  it('blocked = circle-pause(chk면 chkFg, 아니면 chgFg)', () => {
    expect(stepHeadLook(base({ status: 'blocked', tone: 'chk' }))).toEqual({
      iconKind: 'approval',
      icon: 'circle-pause',
      color: 'chkFg',
    });
    expect(stepHeadLook(base({ status: 'blocked', tone: 'chg' }))).toEqual({
      iconKind: 'blocked',
      icon: 'circle-pause',
      color: 'chgFg',
    });
  });
  it('done = circle-check accentText, stopped = circle-pause fg3', () => {
    expect(stepHeadLook(base({ status: 'done' }))).toEqual({
      iconKind: 'done',
      icon: 'circle-check',
      color: 'accentText',
    });
    expect(stepHeadLook(base({ status: 'stopped' }))).toEqual({
      iconKind: 'stopped',
      icon: 'circle-pause',
      color: 'fg3',
    });
  });
  it('머리 글 시계는 진행·기다림만, 5초 간격', () => {
    expect(STEPS_TICK_MS).toBe(5000);
    expect(stepsTicking(base({ status: 'running' }))).toBe(true);
    expect(stepsTicking(base({ status: 'waiting' }))).toBe(true);
    expect(stepsTicking(base({ status: 'blocked' }))).toBe(false);
    expect(stepsTicking(base({ status: 'done' }))).toBe(false);
    expect(stepsTicking(base({ status: 'stopped' }))).toBe(false);
  });
});

describe('시안 장면 상태', () => {
  it('장면 1 진행 중(at 20): 줄 3개, 머리 고리, 한 일 2 · 17초째', () => {
    const v = viewOf(1, 20);
    expect(v.lines).toHaveLength(3);
    expect(stepsHeadText(v, Date.parse('2026-12-08T01:00:20Z'))).toBe('한 일 2 · 17초째');
    expect(stepHeadLook(v).icon).toBe('spinner');
    expect(v.status).toBe('waiting');
    expect(stepLineLook(v.lines[2]!)).toMatchObject({ look: 'state', icon: 'glyph' });
    expect(v.defaultOpen).toBe(true);
  });
  it('장면 1 끝: 접힌 채 시작, circle-check', () => {
    const v = viewOf(1, 'end');
    expect(v.defaultOpen).toBe(false);
    expect(stepHeadLook(v).iconKind).toBe('done');
  });
  it('장면 3 막힘: 펼친 채, 빨강·보라 딱지', () => {
    const v = viewOf(3, 'end');
    expect(v.defaultOpen).toBe(true);
    const tags = v.lines.filter((l) => l.tag).map((l) => [stepLineLook(l).look, l.tag!.tone]);
    expect(tags).toEqual([
      ['fail', 'ds'],
      ['blocked', 'chg'],
    ]);
  });
  it('장면 4 막힘: 흐린 줄 + 노랑 점선 딱지', () => {
    const v = viewOf(4, 'end');
    expect(stepLineLook(v.lines[2]!)).toMatchObject({ look: 'dim', right: 'none' });
    expect(stepLineLook(v.lines[3]!)).toMatchObject({
      look: 'approval',
      iconColor: 'chkFg',
      right: 'tag',
    });
    expect(stepHeadLook(v)).toMatchObject({ iconKind: 'approval', color: 'chkFg' });
  });
  it('장면 1~4 모든 시점에서 두 함수가 던지지 않고 줄마다 값을 낸다', () => {
    for (const scene of [1, 2, 3, 4] as const) {
      for (const at of [...qaStepsSeconds(scene), 'end' as const]) {
        const groups = groupWorkSteps(stepsSnapshotAt(scene, at).workSteps ?? []);
        if (groups.length === 0) continue;
        const v = buildStepsView(groups[0]!);
        expect(() => stepHeadLook(v)).not.toThrow();
        for (const l of v.lines) {
          const look = stepLineLook(l);
          expect(look.look).toBeTruthy();
          if (look.right === 'tag') expect(l.tag).toBeDefined();
          if (look.right === 'text') expect(l.right).toBeTruthy();
        }
      }
    }
  });
});

describe('소스에 값 리터럴이 없다(값은 stepTokens에서만)', () => {
  it('StepsFold.tsx: 색·크기 리터럴 없음, 간격은 STEP_FOLD', () => {
    const src = read('./StepsFold.tsx');
    expect(src).not.toMatch(/['"]#[0-9A-Fa-f]{3,8}['"]/);
    expect(src).not.toMatch(/rgba?\(/);
    expect(src).not.toMatch(/(fontSize|height|width|borderRadius|margin\w*|padding\w*)\s*:\s*-?\d/);
    expect(src).toContain('STEP_FOLD.topPull');
    expect(src).toContain('STEP_FOLD.left');
    expect(src).toContain('STEP_FOLD.bottomGap');
  });
  it('LiveRow.tsx steps 분기: 색·크기 리터럴 없음', () => {
    const src = read('../LiveRow.tsx');
    const fn = /function StepsRow[\s\S]*?\n}\n/.exec(src)?.[0] ?? '';
    const branch = /case 'steps':[\s\S]*?case 'task':/.exec(src)?.[0] ?? '';
    expect(fn).not.toBe('');
    expect(branch).not.toBe('');
    for (const part of [fn, branch]) {
      expect(part).not.toMatch(/['"]#[0-9A-Fa-f]{3,8}['"]/);
      expect(part).not.toMatch(/(fontSize|height|width|margin\w*|padding\w*|color)\s*:/);
    }
  });
  it('StepsFold는 줄 목록을 항상 그리고 접힘을 높이 0으로 처리한다', () => {
    const src = read('./StepsFold.tsx');
    expect(src).toContain('height: open ? undefined : 0');
    expect(src).toContain('accessibilityElementsHidden={!open}');
  });
});
