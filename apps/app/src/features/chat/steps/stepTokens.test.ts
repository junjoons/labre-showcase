import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { IconName } from '../../../components/icons';
import { APP_DARK, APP_LIGHT } from '../../../theme/appColors';
import { STEP_LABEL_TEXT, type StepIconName } from './stepLabels';
import {
  STEP_CAPSULE,
  STEP_COLORS,
  STEP_FOLD,
  STEP_HEAD,
  STEP_ICON,
  STEP_LINE,
  STEP_MOTION,
  STEP_SPINNER,
  STEP_TAG,
  stepCapsuleColors,
  stepLineColors,
  stepTagColors,
} from './stepTokens';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

describe('STEP_COLORS(안 A 색 표 고정)', () => {
  it('밝게 색은 표와 글자 그대로 같다', () => {
    expect(STEP_COLORS.light).toEqual({
      fg: '#111114',
      fg2: '#4E4E55',
      fg3: '#67676E',
      fill: 'rgba(118,118,128,0.12)',
      accentText: '#0B6A51',
      line: 'rgba(60,60,67,0.22)',
      dsFg: '#C4161C',
      dsBg: '#FDECEA',
      chgFg: '#6236C7',
      chgBg: '#F2EDFF',
      chkFg: '#7E5300',
      chkBg: '#FFF1CF',
      bubbleIn: '#F1F1F4',
    });
  });

  it('어둡게 색은 표와 글자 그대로 같다', () => {
    expect(STEP_COLORS.dark).toEqual({
      fg: '#F5F5F7',
      fg2: '#CACAD1',
      fg3: '#A2A2AA',
      fill: 'rgba(118,118,128,0.24)',
      accentText: '#5EDDB2',
      line: 'rgba(120,120,128,0.55)',
      dsFg: '#FF6961',
      dsBg: 'rgba(255,105,97,0.18)',
      chgFg: '#BCA6FF',
      chgBg: 'rgba(150,115,255,0.2)',
      chkFg: '#F2C14E',
      chkBg: 'rgba(242,193,78,0.16)',
      bubbleIn: '#232327',
    });
  });

  it('앱 토큰과 겹치는 색(fg·fg2·fg3·fill·accentText)은 APP_LIGHT·APP_DARK 값과 같다', () => {
    for (const [scheme, app] of [
      ['light', APP_LIGHT],
      ['dark', APP_DARK],
    ] as const) {
      for (const k of ['fg', 'fg2', 'fg3', 'fill', 'accentText'] as const) {
        expect(STEP_COLORS[scheme][k], `${scheme}.${k}`).toBe(app[k]);
      }
    }
  });
});

describe('줄·딱지·고리·머리 줄 값(안 A 값 표 고정)', () => {
  it('STEP_LINE', () => {
    expect(STEP_LINE).toEqual({
      minHeight: 36,
      iconCell: 20,
      icon: 16,
      iconStroke: 2,
      gap: 10,
      size: 15,
      leading: 20,
      tracking: -0.15,
      weight: '400',
      weightRunning: '600',
      rightSize: 14,
      rightLeading: 20,
      rightWeight: '400',
      subSeparator: ' · ',
      connector: { left: 9.5, top: -7, height: 14, width: 1 },
    });
  });

  it('STEP_TAG', () => {
    expect(STEP_TAG).toEqual({
      height: 24,
      padH: 8,
      radius: 7,
      size: 14,
      weight: '600',
      leadingEm: 1,
      dashWidth: 1,
    });
  });

  it('STEP_SPINNER', () => {
    expect(STEP_SPINNER).toEqual({ size: 14, border: 2, durationMs: 900, reduceMotionMs: 1800 });
  });

  it('STEP_HEAD', () => {
    expect(STEP_HEAD).toEqual({
      height: 36,
      size: 15,
      weight: '600',
      leading: 20,
      iconCell: 20,
      icon: 16,
      iconStroke: 2,
      iconGap: 10,
      chevron: 16,
      chevronStroke: 2,
      chevronGap: 6,
      hit: { top: 4, bottom: 4, left: 6, right: 10 },
      pressedOpacity: 0.6,
      stop: {
        height: 36,
        padH: 4,
        size: 15,
        weight: '600',
        leading: 20,
        hit: { top: 4, bottom: 4, left: 8, right: 8 },
        pressedOpacity: 0.7,
      },
    });
  });

  it('STEP_FOLD', () => {
    expect(STEP_FOLD).toEqual({ topPull: 3, left: 6, bottomGap: 2 });
  });

  it('STEP_MOTION', () => {
    expect(STEP_MOTION).toEqual({
      connector: { durationMs: 160, easing: 'ease-out' },
      lineIn: { delayMs: 100, durationMs: 300, curve: [0.16, 1, 0.3, 1], rise: 6 },
      iconSwap: { fromScale: 0.7, durationMs: 220, curve: [0.16, 1, 0.3, 1] },
      rightIn: { fromX: 4, durationMs: 240, easing: 'ease-out' },
      finish: {
        iconMs: 220,
        holdMs: 900,
        collapseMs: 340,
        collapseCurve: [0.4, 0, 0.2, 1],
        fadeMs: 200,
      },
      expand: { durationMs: 320, curve: [0.16, 1, 0.3, 1] },
      chevron: { durationMs: 220, curve: [0.16, 1, 0.3, 1] },
      enter: { delayMs: 120, durationMs: 220, curve: [0.2, 0.8, 0.2, 1], rise: 6 },
    });
  });
});

describe('STEP_MOTION 값표(D-547): 시안 글자 그대로', () => {
  it('새 줄·아이콘 바뀜·결과 글·끝남·펼침·화살표·등장', () => {
    const m = STEP_MOTION;
    expect([m.connector.durationMs, m.connector.easing]).toEqual([160, 'ease-out']);
    expect(m.lineIn).toEqual({ delayMs: 100, durationMs: 300, curve: [0.16, 1, 0.3, 1], rise: 6 });
    expect(m.iconSwap).toEqual({ fromScale: 0.7, durationMs: 220, curve: [0.16, 1, 0.3, 1] });
    expect(m.rightIn).toEqual({ fromX: 4, durationMs: 240, easing: 'ease-out' });
    expect(m.finish.iconMs).toBe(220);
    expect(m.finish.holdMs).toBe(900);
    expect(m.finish.collapseMs).toBe(340);
    expect(m.finish.collapseCurve).toEqual([0.4, 0, 0.2, 1]);
    expect(m.finish.fadeMs).toBe(200);
    expect(m.expand).toEqual({ durationMs: 320, curve: [0.16, 1, 0.3, 1] });
    expect(m.chevron).toEqual({ durationMs: 220, curve: [0.16, 1, 0.3, 1] });
    expect(m.enter).toEqual({ delayMs: 120, durationMs: 220, curve: [0.2, 0.8, 0.2, 1], rise: 6 });
  });
});

describe('줄 색 규칙·딱지 색', () => {
  const c = STEP_COLORS.light;
  it('도구 줄: 이름표 fg, 보조 fg2, 아이콘 fg2', () => {
    expect(stepLineColors('light', 'tool')).toEqual({ label: c.fg, sub: c.fg2, icon: c.fg2 });
  });
  it('상태 줄: 이름표 fg2, 보조 fg3, 아이콘 fg3', () => {
    expect(stepLineColors('light', 'state')).toEqual({ label: c.fg2, sub: c.fg3, icon: c.fg3 });
  });
  it('승인 전 흐린 줄은 모두 fg3', () => {
    expect(stepLineColors('dark', 'dim')).toEqual({
      label: STEP_COLORS.dark.fg3,
      sub: STEP_COLORS.dark.fg3,
      icon: STEP_COLORS.dark.fg3,
    });
  });
  it('실패 줄 아이콘 dsFg, 멈춤 줄 아이콘 chgFg(승인 대기 chkFg)·이름표 fg', () => {
    expect(stepLineColors('light', 'fail').icon).toBe(c.dsFg);
    expect(stepLineColors('light', 'blocked')).toMatchObject({ label: c.fg, icon: c.chgFg });
    expect(stepLineColors('light', 'approval')).toMatchObject({ label: c.fg, icon: c.chkFg });
  });
  it('딱지: 빨강 ds, 보라 chg, 노랑 chk(점선 테두리 chkFg)', () => {
    expect(stepTagColors('light', 'ds')).toEqual({ bg: c.dsBg, fg: c.dsFg, border: null });
    expect(stepTagColors('light', 'chg')).toEqual({ bg: c.chgBg, fg: c.chgFg, border: null });
    expect(stepTagColors('dark', 'chk')).toEqual({
      bg: STEP_COLORS.dark.chkBg,
      fg: STEP_COLORS.dark.chkFg,
      border: STEP_COLORS.dark.chkFg,
    });
  });
});

describe('눌리는 자리(44 이상)', () => {
  it('머리 줄: 보이는 높이 + 위아래 넓힘 >= 44', () => {
    expect(STEP_HEAD.height + STEP_HEAD.hit.top + STEP_HEAD.hit.bottom).toBeGreaterThanOrEqual(44);
  });
  it('중지: 보이는 높이 + 위아래 넓힘 >= 44', () => {
    const s = STEP_HEAD.stop;
    expect(s.height + s.hit.top + s.hit.bottom).toBeGreaterThanOrEqual(44);
  });
});

describe('STEP_ICON·icons.tsx', () => {
  it('StepIconName 전부가 IconName으로 대응된다(타입 검사 + 값 확인)', () => {
    const names = Object.keys(STEP_ICON) as StepIconName[];
    const used = new Set(Object.values(STEP_LABEL_TEXT).map((x) => x.icon));
    for (const u of used) expect(names).toContain(u);
    const typed: Record<StepIconName, IconName> = STEP_ICON;
    expect(typed['circle-check']).toBe('circle-check');
  });

  it('STEP_ICON이 가리키는 아이콘 모두 icons.tsx PATHS에 경로가 있다', () => {
    const src = read('../../../components/icons.tsx');
    const block = /const PATHS = \{([\s\S]*?)\} as const;/.exec(src)?.[1] ?? '';
    for (const name of Object.values(STEP_ICON)) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = new RegExp(`(?:^|\\n)\\s*(?:'${escaped}'|${escaped}):\\s*\\[([\\s\\S]*?)\\],`).exec(
        block,
      );
      expect(m, `PATHS.${name}`).not.toBeNull();
      expect([...(m?.[1] ?? '').matchAll(/'([^']+)'/g)].length, name).toBeGreaterThan(0);
    }
  });

  it('원을 쓰는 새 아이콘은 기존 방식의 원 경로를 쓴다', () => {
    const src = read('../../../components/icons.tsx');
    for (const name of ['circle-check', 'circle-pause', 'circle-x', 'globe']) {
      const m = new RegExp(`'?${name}'?:\\s*\\[\\s*'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0'`).exec(
        src,
      );
      expect(m, name).not.toBeNull();
    }
  });
});

describe('부품 소스에 값 리터럴이 없다(값은 stepTokens에서만)', () => {
  for (const f of ['StepLine.tsx', 'StepsHead.tsx', 'StepSpinner.tsx']) {
    it(`${f}: 색 리터럴·fontSize·height·borderRadius 숫자 리터럴 없음`, () => {
      const src = read(`./${f}`);
      expect(src).not.toMatch(/['"]#[0-9A-Fa-f]{3,8}['"]/);
      expect(src).not.toMatch(/(fontSize|height|borderRadius)\s*:\s*-?\d/);
    });
  }
});

describe('STEP_CAPSULE(D-548 위쪽 오른쪽 캡슐 값 표 고정)', () => {
  it('높이·모서리·점·글·폭·간격·눌리는 자리·등장 움직임·78% 딱지 색이 시안 표와 글자 그대로 같다', () => {
    expect(STEP_CAPSULE).toEqual({
      height: 30,
      radius: 15,
      dot: 8,
      size: 14,
      weight: '600',
      leading: 20,
      checkWidth: 94,
      rightMargin: 16,
      minGap: 6,
      working: { padLeft: 12, padRight: 12, gap: 6 },
      check: { padLeft: 12, padRight: 13, gap: 7 },
      hit: { top: 7, bottom: 7, left: 6, right: 6 },
      enter: { fromScale: 0.92, durationMs: 300, curve: [0.16, 1, 0.3, 1] },
      tint: {
        light: {
          chg: 'rgba(242,237,255,0.78)',
          chk: 'rgba(255,241,207,0.78)',
        },
        dark: {
          chg: 'rgba(150,115,255,0.156)',
          chk: 'rgba(242,193,78,0.125)',
        },
      },
    });
  });

  it('눌리는 높이: 보이는 높이 30 + 위아래 7 = 44 이상', () => {
    expect(
      STEP_CAPSULE.height + STEP_CAPSULE.hit.top + STEP_CAPSULE.hit.bottom,
    ).toBeGreaterThanOrEqual(44);
  });

  it('stepCapsuleColors: 밝게·어둡게 × 보라·노랑 색이 표와 같다', () => {
    expect(stepCapsuleColors('light', 'chg')).toEqual({
      bg: 'rgba(242,237,255,0.78)',
      fg: '#6236C7',
    });
    expect(stepCapsuleColors('light', 'chk')).toEqual({
      bg: 'rgba(255,241,207,0.78)',
      fg: '#7E5300',
    });
    expect(stepCapsuleColors('dark', 'chg')).toEqual({
      bg: 'rgba(150,115,255,0.156)',
      fg: '#BCA6FF',
    });
    expect(stepCapsuleColors('dark', 'chk')).toEqual({
      bg: 'rgba(242,193,78,0.125)',
      fg: '#F2C14E',
    });
  });

  it('ChatScreen.tsx 캡슐 부분에 색 리터럴이 없고 stepTokens·theme만 읽는다', () => {
    const src = read('../ChatScreen.tsx');
    expect(src).not.toMatch(/['"]#[0-9A-Fa-f]{3,8}['"]/);
    expect(src).not.toMatch(/\brgba?\s*\(/);
    expect(src).toContain('STEP_CAPSULE');
    expect(src).toContain('stepCapsuleColors');
    expect(src).toContain('useTheme');
  });
});
