import { describe, expect, it } from 'vitest';
import { APP_COLORS, APP_DARK } from './appColors';
import { LABRE_DARK, LABRE_LIGHT } from '../../../../packages/shared/src/tokens';

// WCAG 대비 계산. 다크 글자 색을 시험으로 묶어 두는 데 쓴다(D-32).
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

const DARK_BACKGROUNDS = [APP_DARK.bg, APP_DARK.surface];

describe('contrast', () => {
  it('흑백은 21:1, 같은 색은 1:1', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  it('반투명 배경은 바탕 위에 올려 계산한다', () => {
    // 투명도 0이면 바탕과 같다
    expect(contrast('#FFFFFF', 'rgba(255,255,255,0)', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#FFFFFF', 'rgba(0,0,0,1)', '#FFFFFF')).toBeCloseTo(21, 1);
  });
  it('색 표기를 읽지 못하면 던진다', () => {
    expect(() => contrast('red', '#000000')).toThrow();
  });
});

describe('앱 다크 글자 색(D-32)', () => {
  it('다크 배경 둘 다에서 주 글자는 7:1 이상', () => {
    for (const bg of DARK_BACKGROUNDS) expect(contrast(APP_DARK.fg, bg)).toBeGreaterThanOrEqual(7);
  });
  it('다크 fg는 거의 흰색이다', () => {
    expect(contrast(APP_DARK.fg, '#FFFFFF')).toBeLessThan(1.1);
  });
  it('보조·3차 글자는 4.5:1 이상이고 지금보다 눈에 띄게 밝다', () => {
    for (const bg of [...DARK_BACKGROUNDS, APP_DARK.surface2]) {
      expect(contrast(APP_DARK.fg2, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(APP_DARK.fg3, bg)).toBeGreaterThanOrEqual(4.5);
    }
    for (const bg of DARK_BACKGROUNDS) {
      expect(contrast(APP_DARK.fg2, bg)).toBeGreaterThan(contrast(LABRE_DARK.fg2, bg) + 1);
      expect(contrast(APP_DARK.fg3, bg)).toBeGreaterThan(contrast(LABRE_DARK.fg3, bg) + 1);
    }
  });
  it('보조는 주 글자보다 어둡고 3차보다 밝다(위계 유지)', () => {
    for (const bg of DARK_BACKGROUNDS) {
      expect(contrast(APP_DARK.fg, bg)).toBeGreaterThan(contrast(APP_DARK.fg2, bg));
      expect(contrast(APP_DARK.fg2, bg)).toBeGreaterThan(contrast(APP_DARK.fg3, bg));
    }
  });
  it('강조 글자와 태그 글자는 두 배경 모두 4.5:1 이상', () => {
    for (const base of DARK_BACKGROUNDS) {
      expect(contrast(APP_DARK.accentText, base)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(APP_DARK.accentText, APP_DARK.accentSoft, base)).toBeGreaterThanOrEqual(4.5);
      for (const [fg, bg] of [
        ['ddFg', 'ddBg'],
        ['chgFg', 'chgBg'],
        ['chkFg', 'chkBg'],
        ['recFg', 'recBg'],
        ['destructive', 'destructiveSoft'],
      ] as const)
        expect(contrast(APP_DARK[fg], APP_DARK[bg], base)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('말풍선 글자 대비', () => {
    expect(contrast(APP_DARK.fg, APP_DARK.bubbleIn)).toBeGreaterThanOrEqual(7);
    expect(contrast(APP_DARK.bubbleOutFg, APP_DARK.bubbleOut)).toBeGreaterThanOrEqual(4.5);
  });
  it('다크 외 토큰은 shared 값 그대로, 라이트는 건드리지 않는다', () => {
    const { fg, fg2, fg3, ...rest } = APP_DARK;
    const { fg: _a, fg2: _b, fg3: _c, ...sharedRest } = LABRE_DARK;
    expect(rest).toEqual(sharedRest);
    expect([fg, fg2, fg3]).not.toEqual([_a, _b, _c]);
    expect(APP_COLORS.light).toEqual(LABRE_LIGHT);
    expect(Object.keys(APP_DARK)).toEqual(Object.keys(LABRE_DARK));
  });
});
