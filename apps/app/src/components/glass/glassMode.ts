// 유리(GlassView)를 쓸지 불투명 대체를 쓸지 정하는 순수 판정(D-88).
// 유리는 isLiquidGlassAvailable()와 isGlassEffectAPIAvailable()가 둘 다 참이고 투명도 줄이기가 꺼졌을 때만.
// 불투명 대체는 0.5px 테두리, 명암 높이기면 어느 쪽이든 1px 테두리(진한 glassBorder는 팔레트가 준다).
export type GlassPlan = { kind: 'glass' | 'solid'; borderWidth: 0 | 0.5 | 1 };

export function glassPlan(input: {
  liquidGlass: boolean;
  effectApi: boolean;
  reduceTransparency: boolean;
  increaseContrast: boolean;
}): GlassPlan {
  const kind =
    input.liquidGlass && input.effectApi && !input.reduceTransparency ? 'glass' : 'solid';
  const borderWidth = input.increaseContrast ? 1 : kind === 'solid' ? 0.5 : 0;
  return { kind, borderWidth };
}

/** 화면 위쪽 가장자리: 평소에는 바탕색 페이드, 투명도 줄이기에서는 페이드가 사라져 글자가 칩과 겹치므로 불투명 띠(critique P2). */
export function topEdgePlan(reduceTransparency: boolean): 'fade' | 'band' {
  return reduceTransparency ? 'band' : 'fade';
}
