import { describe, expect, it } from 'vitest';
import { inputTextProps, textStyle, TYPE_SCALE, type TextVariant } from './textStyle';

const variants = Object.keys(TYPE_SCALE) as TextVariant[];

describe('글자 크기 기준', () => {
  it('UI_AUDIT §1.2 표 값 그대로다', () => {
    const table = Object.fromEntries(
      variants.map((v) => [v, [TYPE_SCALE[v].size, TYPE_SCALE[v].weight]]),
    );
    expect(table).toEqual({
      largeTitle: [35, '700'],
      title1: [31, '700'],
      title2: [23, '700'],
      headline: [18, '600'],
      body: [18, '400'],
      bodyStrong: [18, '600'],
      subhead: [16, '400'],
      sectionLabel: [15, '600'],
      footnote: [14, '400'],
      tag: [14, '600'],
      timer: [64, '300'],
    });
  });

  it('13pt 미만 변형이 없고 본문은 18pt다', () => {
    for (const v of variants) expect(TYPE_SCALE[v].size).toBeGreaterThanOrEqual(13);
    expect(textStyle('body').fontSize).toBe(18);
  });

  it('배율 상한은 1.0~1.6이고 타이머는 고정, 본문은 1.6이다', () => {
    for (const v of variants) {
      expect(TYPE_SCALE[v].maxScale).toBeGreaterThanOrEqual(1);
      expect(TYPE_SCALE[v].maxScale).toBeLessThanOrEqual(1.6);
    }
    expect(TYPE_SCALE.timer.maxScale).toBe(1);
    expect(TYPE_SCALE.body.maxScale).toBe(1.6);
  });

  it('제목 변형은 자간 -0.02~-0.03em, 나머지는 -0.01em이다', () => {
    for (const v of variants) {
      const em = textStyle(v).letterSpacing / TYPE_SCALE[v].size;
      if (v === 'largeTitle' || v === 'title1' || v === 'title2') {
        expect(em).toBeLessThanOrEqual(-0.02);
        expect(em).toBeGreaterThanOrEqual(-0.03 - 1e-9);
      } else expect(em).toBeCloseTo(-0.01);
    }
  });

  it('tabular-nums는 타이머 또는 요청한 칸에만 붙는다', () => {
    expect(textStyle('body').fontVariant).toBeUndefined();
    expect(textStyle('footnote', true).fontVariant).toEqual(['tabular-nums']);
    expect(textStyle('timer').fontVariant).toEqual(['tabular-nums']);
  });

  it('글꼴을 지정하지 않는다(시스템 글꼴)', () => {
    expect(textStyle('body')).not.toHaveProperty('fontFamily');
  });

  it('TextInput도 글자 키움을 켜고 변형의 배율 상한을 쓴다', () => {
    const p = inputTextProps('body');
    expect(p.allowFontScaling).toBe(true);
    expect(p.maxFontSizeMultiplier).toBe(1.6);
    expect(p.style.fontSize).toBe(18);
    expect(p.style).not.toHaveProperty('lineHeight');
  });
});
