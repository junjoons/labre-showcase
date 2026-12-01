import { describe, expect, it } from 'vitest';
import { RADIUS, SPACE } from './tokens';

describe('간격·모서리 토큰(D-257)', () => {
  it('간격 단계는 4·8·12·16·20·24·32, 화면 좌우 20, 묶음 사이 24', () => {
    expect([SPACE.xs, SPACE.s, SPACE.m, SPACE.l, SPACE.xl, SPACE.xxl, SPACE.xxxl]).toEqual([
      4, 8, 12, 16, 20, 24, 32,
    ]);
    expect(SPACE.screenX).toBe(20);
    expect(SPACE.groupGap).toBe(24);
  });

  it('모서리는 입력칸 12, 줄 카드·띠 18, 카드 22, 묶음 26, 시트 38, 캡슐 999', () => {
    expect(RADIUS).toEqual({ input: 12, row: 18, card: 22, group: 26, sheet: 38, capsule: 999 });
  });
});
