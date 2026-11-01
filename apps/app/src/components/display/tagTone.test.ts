import { describe, expect, it } from 'vitest';
import { LABRE_LIGHT } from '../../../../../packages/shared/src/tokens';
import { tagStyle, TOUCH_MIN } from './tagTone';

describe('tagStyle', () => {
  it('확인 필요만 점선 테두리다', () => {
    expect(tagStyle('check', LABRE_LIGHT).borderStyle).toBe('dashed');
    for (const t of ['dday', 'changed', 'fill', 'na'] as const) {
      expect(tagStyle(t, LABRE_LIGHT).borderStyle).toBe('solid');
    }
  });
  it('D-day는 dd색을 쓴다', () => {
    const s = tagStyle('dday', LABRE_LIGHT);
    expect(s.color).toBe(LABRE_LIGHT.ddFg);
    expect(s.backgroundColor).toBe(LABRE_LIGHT.ddBg);
  });
  it('터치 타깃 최소는 44다', () => expect(TOUCH_MIN).toBe(44));
});
