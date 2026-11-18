import { describe, expect, it } from 'vitest';
import {
  BOTTOM_FADE,
  bottomEdgePlan,
  glassPlan,
  TOP_BLUR_LAYERS,
  TOP_TINT,
  topEdgePlan,
} from './glassMode';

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

describe('topEdgePlan(위쪽 가장자리, D-90·D-237)', () => {
  it('평소에는 뒤 대화를 흐리는 점진 블러(D-237)', () => {
    expect(topEdgePlan(false)).toBe('blur');
  });
  it('투명도 줄이기에서는 페이드 대신 불투명 띠(critique P2)', () => {
    expect(topEdgePlan(true)).toBe('band');
  });
});

describe('TOP_BLUR_LAYERS(점진 블러 층, D-237)', () => {
  it('층은 셋 이상이고, 뒤로 갈수록 세고 더 위에서 끝난다(위로 갈수록 흐림)', () => {
    expect(TOP_BLUR_LAYERS.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < TOP_BLUR_LAYERS.length; i++) {
      const prev = TOP_BLUR_LAYERS[i - 1]!;
      const cur = TOP_BLUR_LAYERS[i]!;
      expect(cur.intensity).toBeGreaterThan(prev.intensity);
      expect(cur.clearAt).toBeLessThan(prev.clearAt);
      expect(cur.solidTo).toBeLessThanOrEqual(prev.solidTo);
    }
  });
  it('가장 약한 층이 띠 아래 끝(1)에서 완전히 투명해져 경계선이 없다', () => {
    expect(TOP_BLUR_LAYERS[0]!.clearAt).toBe(1);
    for (const l of TOP_BLUR_LAYERS) expect(l.clearAt).toBeLessThanOrEqual(1);
  });
  it('각 층은 단차 없이 서서히 사라진다(불투명 구간 끝 < 투명 지점)', () => {
    for (const l of TOP_BLUR_LAYERS) {
      expect(l.solidTo).toBeGreaterThanOrEqual(0);
      expect(l.clearAt - l.solidTo).toBeGreaterThanOrEqual(0.3);
    }
  });
  it('세기는 expo-blur 범위(1-100) 안', () => {
    for (const l of TOP_BLUR_LAYERS) {
      expect(l.intensity).toBeGreaterThanOrEqual(1);
      expect(l.intensity).toBeLessThanOrEqual(100);
    }
  });
});

describe('TOP_TINT(상태 표시줄 대비용 옅은 바탕색, D-237)', () => {
  it('최소로: 맨 위도 반투명이고 띠 아래 끝 전에 사라진다(가리는 페이드로 돌아가지 않게)', () => {
    expect(TOP_TINT.maxOpacity).toBeGreaterThan(0);
    expect(TOP_TINT.maxOpacity).toBeLessThanOrEqual(0.4);
    expect(TOP_TINT.clearAt).toBeLessThan(1);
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
