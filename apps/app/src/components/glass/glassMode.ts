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

/** 아래쪽 페이드(D-159): 화면 맨 아래(탭 바 밑·홈 인디케이터 둘레)에서 바탕색이 투명 -> maxOpacity로 짙어진다. */
export const BOTTOM_FADE = { height: 44, maxOpacity: 0.8 } as const;

/**
 * 화면 아래쪽 가장자리(D-159, 피클 레퍼런스): 대화는 입력창·탭 바(유리) 뒤로 화면 끝까지 이어지고 맨 아래만 옅게 흐려진다.
 * 투명도 줄이기에서는 유리가 불투명 면이 되므로 위쪽(topEdgePlan)처럼 입력창·탭 바 영역(overlayHeight)을 불투명 띠로 덮는다.
 */
export function bottomEdgePlan(
  reduceTransparency: boolean,
  overlayHeight: number,
): { kind: 'fade' | 'band'; height: number } {
  return reduceTransparency
    ? { kind: 'band', height: overlayHeight }
    : { kind: 'fade', height: BOTTOM_FADE.height };
}
