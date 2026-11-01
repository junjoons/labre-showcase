import { describe, expect, it } from 'vitest';
import { COMPARE, PLUS_PRICE, hasPlus } from './model';

describe('무료·Plus 모델', () => {
  it('비교표는 7행이고 Plus 전용 3행은 무료에 없다', () => {
    expect(COMPARE).toHaveLength(7);
    const plusOnly = COMPARE.filter((r) => r.plusOnly);
    expect(plusOnly).toHaveLength(3);
    expect(plusOnly.every((r) => !r.free && r.plus)).toBe(true);
  });
  it('공통 기능은 양쪽 모두 포함', () => {
    expect(COMPARE.filter((r) => !r.plusOnly).every((r) => r.free && r.plus)).toBe(true);
  });
  it('가격과 권한 플래그', () => {
    expect(PLUS_PRICE).toBe('월 [금액 가림]');
    expect(hasPlus('free')).toBe(false);
    expect(hasPlus('plus')).toBe(true);
  });
});
