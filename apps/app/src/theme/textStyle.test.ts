import { describe, expect, it } from 'vitest';
import { PRETENDARD, textStyle } from './textStyle';

describe('textStyle', () => {
  it('숫자는 tabular-nums이고 자간은 -0.01em이다', () => {
    const style = textStyle(20, true);
    expect(style.fontVariant).toEqual(['tabular-nums']);
    expect(style.letterSpacing).toBeCloseTo(-0.2);
  });

  it('행간은 토큰 비율을 따른다', () => {
    expect(textStyle(15, true).lineHeight).toBe(21);
  });

  it('폰트가 준비되면 Pretendard를 쓰고 그 전에는 시스템 폰트로 둔다', () => {
    expect(textStyle(15, true).fontFamily).toBe(PRETENDARD);
    expect(textStyle(15, false).fontFamily).toBeUndefined();
  });
});
