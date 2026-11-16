import { describe, expect, it } from 'vitest';
import { CHIPS, type ChipKey } from '../../../../packages/shared/src/templates/chips';
import { sectionChipColors } from '../features/chat/sectionChipModel';
import { APP_COLORS, APP_COLORS_HC, APP_DARK, APP_LIGHT, type AppTheme } from './appColors';

// WCAG 대비 계산. 글자 색을 시험으로 묶어 두는 데 쓴다(D-32, D-88 v3 토큰).
type Rgba = { r: number; g: number; b: number; a: number };

function parseColor(c: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(c);
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
  if (rgba)
    return { r: +rgba[1]!, g: +rgba[2]!, b: +rgba[3]!, a: rgba[4] === undefined ? 1 : +rgba[4] };
  throw new Error(`색을 읽지 못했다: ${c}`);
}

/** 반투명 색을 불투명 바탕 위에 올린 결과. */
function over(f: Rgba, b: Rgba): Rgba {
  const mix = (x: number, y: number) => x * f.a + y * (1 - f.a);
  return { r: mix(f.r, b.r), g: mix(f.g, b.g), b: mix(f.b, b.b), a: 1 };
}

function luminance({ r, g, b }: Rgba): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 대비 비. 배경이 반투명이면 `base` 위에 먼저 올리고, 글자색이 반투명이면 그 위에 올린다. */
function contrast(fg: string, bg: string, base = '#000000'): number {
  const back = over(parseColor(bg), parseColor(base));
  const a = luminance(over(parseColor(fg), back));
  const b = luminance(back);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const SETS: Record<string, AppTheme> = {
  light: APP_COLORS.light,
  dark: APP_COLORS.dark,
  'light 명암 높이기': APP_COLORS_HC.light,
  'dark 명암 높이기': APP_COLORS_HC.dark,
};

describe('contrast', () => {
  it('흑백은 21:1, 같은 색은 1:1', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  it('반투명 배경은 바탕 위에 올려 계산한다', () => {
    expect(contrast('#FFFFFF', 'rgba(255,255,255,0)', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#FFFFFF', 'rgba(0,0,0,1)', '#FFFFFF')).toBeCloseTo(21, 1);
  });
  it('색 표기를 읽지 못하면 던진다', () => {
    expect(() => contrast('red', '#000000')).toThrow();
  });
});

describe('v3 색 표(DESIGN.md colors)', () => {
  it('라이트', () => {
    const c = APP_LIGHT;
    expect([c.bg, c.grouped, c.bubbleIn, c.fg, c.fg2, c.fg3]).toEqual([
      '#FFFFFF',
      '#F4F4F7',
      '#F1F1F4',
      '#111114',
      '#4E4E55',
      '#67676E',
    ]);
    expect([c.accent, c.accentText, c.accentSoft, c.urgent, c.glassSolid]).toEqual([
      '#0F7B5F',
      '#0B6A51',
      '#E4F3EC',
      '#B0300C',
      '#EEEEF2',
    ]);
  });
  it('다크', () => {
    const c = APP_DARK;
    expect([c.bg, c.surface, c.bubbleIn, c.fg, c.fg2, c.fg3]).toEqual([
      '#000000',
      '#1C1C1E',
      '#232327',
      '#F5F5F7',
      '#CACAD1',
      '#A2A2AA',
    ]);
    expect([c.bubbleOut, c.accent, c.accentFg, c.urgent, c.glassSolid]).toEqual([
      '#17795D',
      '#3CCB9C',
      '#00160E',
      '#FF8A6E',
      '#2A2A2E',
    ]);
  });
  it('토큰 이름은 라이트·다크·명암 높이기가 모두 같다', () => {
    const keys = Object.keys(APP_LIGHT).sort();
    for (const t of Object.values(SETS)) expect(Object.keys(t).sort()).toEqual(keys);
  });
});

describe('글자 색 대비 4.5:1 이상(라이트·다크·명암 높이기 모두)', () => {
  for (const [name, t] of Object.entries(SETS)) {
    const dark = name.startsWith('dark');
    const backs = [t.bg, t.grouped, t.surface, t.surface2, t.bubbleIn, t.glassSolid];
    it(`${name}: 주·보조·3차 글자는 모든 면에서`, () => {
      for (const bg of backs)
        for (const fg of [t.fg, t.fg2, t.fg3])
          expect(contrast(fg, bg, t.bg)).toBeGreaterThanOrEqual(4.5);
    });
    it(`${name}: 주 글자는 7:1 이상, 위계가 유지된다`, () => {
      for (const bg of [t.bg, t.surface]) {
        expect(contrast(t.fg, bg)).toBeGreaterThanOrEqual(7);
        expect(contrast(t.fg, bg)).toBeGreaterThan(contrast(t.fg2, bg));
        expect(contrast(t.fg2, bg)).toBeGreaterThanOrEqual(contrast(t.fg3, bg));
      }
    });
    it(`${name}: 강조·태그·급함 글자`, () => {
      for (const base of [t.bg, t.surface, t.grouped]) {
        expect(contrast(t.accentText, base)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.accentText, t.accentSoft, base)).toBeGreaterThanOrEqual(4.5);
        for (const [fg, bg] of [
          ['ddFg', 'ddBg'],
          ['chgFg', 'chgBg'],
          ['chkFg', 'chkBg'],
          ['recFg', 'recBg'],
          ['destructive', 'destructiveSoft'],
        ] as const)
          expect(contrast(t[fg], t[bg], base)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.urgent, base)).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`${name}: 버튼·말풍선 글자`, () => {
      expect(contrast(t.accentFg, t.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.bubbleOutFg, t.bubbleOut)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.fg, t.bubbleIn)).toBeGreaterThanOrEqual(7);
      if (!dark) expect(contrast('#FFFFFF', t.urgent)).toBeGreaterThanOrEqual(6.4);
    });
  }
});

describe('말풍선 안 구분 칩 글자 대비 4.5:1 이상(D-194, 밝은·어두운·명암 높이기)', () => {
  for (const [name, t] of Object.entries(SETS))
    it(`${name}: 칩 바탕은 Labre 말풍선 위에 올려 계산한다`, () => {
      for (const key of Object.keys(CHIPS) as ChipKey[]) {
        const { bg, fg } = sectionChipColors(key, t);
        const back = over(parseColor(bg), parseColor(t.bubbleIn));
        const backHex = `rgba(${Math.round(back.r)},${Math.round(back.g)},${Math.round(back.b)},1)`;
        expect(contrast(fg, backHex), `${key}`).toBeGreaterThanOrEqual(4.5);
      }
    });
});

describe('명암 높이기 한 벌', () => {
  it('보조·3차 글자는 한 단계 진하고 구분선·유리 테두리도 진하다', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const base = APP_COLORS[scheme];
      const hc = APP_COLORS_HC[scheme];
      expect(contrast(hc.fg2, base.bg)).toBeGreaterThan(contrast(base.fg2, base.bg));
      expect(contrast(hc.fg3, base.bg)).toBeGreaterThan(contrast(base.fg3, base.bg));
      expect(contrast(hc.sep, base.bg)).toBeGreaterThan(contrast(base.sep, base.bg));
      expect(contrast(hc.glassBorder, base.bg)).toBeGreaterThan(
        contrast(base.glassBorder, base.bg),
      );
    }
  });
  it('그 네 가지 말고는 보통 값 그대로다', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { fg2, fg3, sep, glassBorder, ...rest } = APP_COLORS_HC[scheme];
      const { fg2: _a, fg3: _b, sep: _c, glassBorder: _d, ...baseRest } = APP_COLORS[scheme];
      expect(rest).toEqual(baseRest);
      expect([fg2, fg3, sep, glassBorder]).not.toEqual([_a, _b, _c, _d]);
    }
  });
});
