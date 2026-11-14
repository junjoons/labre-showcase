import { describe, expect, it } from 'vitest';
import { BOTTOM_FADE, bottomEdgePlan, glassPlan, topEdgePlan } from './glassMode';

const on = {
  liquidGlass: true,
  effectApi: true,
  reduceTransparency: false,
  increaseContrast: false,
};

describe('glassPlan', () => {
  it('두 API가 모두 참이고 설정이 꺼져 있으면 유리다', () => {
    expect(glassPlan(on)).toEqual({ kind: 'glass', borderWidth: 0 });
  });
  it('isLiquidGlassAvailable이 거짓이면 불투명 대체다', () => {
    expect(glassPlan({ ...on, liquidGlass: false }).kind).toBe('solid');
  });
  it('isGlassEffectAPIAvailable이 거짓이면 불투명 대체다', () => {
    expect(glassPlan({ ...on, effectApi: false }).kind).toBe('solid');
  });
  it('둘 다 거짓이어도 불투명이고 0.5 테두리다', () => {
    expect(glassPlan({ ...on, liquidGlass: false, effectApi: false })).toEqual({
      kind: 'solid',
      borderWidth: 0.5,
    });
  });
  it('투명도 줄이기면 유리를 쓸 수 있어도 불투명 + 0.5 테두리다', () => {
    expect(glassPlan({ ...on, reduceTransparency: true })).toEqual({
      kind: 'solid',
      borderWidth: 0.5,
    });
  });
  it('명암 높이기면 테두리가 굵다(유리 위에도 생긴다)', () => {
    expect(glassPlan({ ...on, increaseContrast: true })).toEqual({ kind: 'glass', borderWidth: 1 });
    expect(glassPlan({ ...on, increaseContrast: true, reduceTransparency: true })).toEqual({
      kind: 'solid',
      borderWidth: 1,
    });
    expect(glassPlan({ ...on, effectApi: false, increaseContrast: true })).toEqual({
      kind: 'solid',
      borderWidth: 1,
    });
  });
  it('16가지 조합 모두 유리는 네 조건이 맞을 때만이다', () => {
    for (const a of [true, false])
      for (const b of [true, false])
        for (const c of [true, false])
          for (const d of [true, false]) {
            const p = glassPlan({
              liquidGlass: a,
              effectApi: b,
              reduceTransparency: c,
              increaseContrast: d,
            });
            expect(p.kind === 'glass').toBe(a && b && !c);
            expect(p.borderWidth).toBe(d ? 1 : p.kind === 'solid' ? 0.5 : 0);
          }
  });
});

describe('topEdgePlan(위쪽 가장자리 페이드, D-90)', () => {
  it('평소에는 바탕색 페이드', () => {
    expect(topEdgePlan(false)).toBe('fade');
  });
  it('투명도 줄이기에서는 페이드 대신 불투명 띠(critique P2)', () => {
    expect(topEdgePlan(true)).toBe('band');
  });
});

describe('bottomEdgePlan(아래쪽 가장자리, D-159)', () => {
  it('평소에는 띠 없이 화면 맨 아래만 바탕색으로 옅게 흐려진다(대화가 입력창·탭 바 뒤로 이어짐)', () => {
    expect(bottomEdgePlan(false, 160)).toEqual({ kind: 'fade', height: BOTTOM_FADE.height });
    expect(BOTTOM_FADE.height).toBeLessThanOrEqual(48);
    expect(BOTTOM_FADE.maxOpacity).toBeGreaterThan(0);
    expect(BOTTOM_FADE.maxOpacity).toBeLessThan(1);
  });
  it('투명도 줄이기에서는 입력창·탭 바 영역 전체를 불투명 띠로(위쪽과 같은 규칙)', () => {
    expect(bottomEdgePlan(true, 160)).toEqual({ kind: 'band', height: 160 });
  });
});
