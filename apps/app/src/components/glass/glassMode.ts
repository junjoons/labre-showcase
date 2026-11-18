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

/**
 * 화면 위쪽 가장자리: 평소에는 뒤 대화를 실제로 흐리는 점진 블러(D-237, 피클 레퍼런스: 글자가 사라지지 않고 흐릿하게 비친다).
 * 투명도 줄이기에서는 블러가 꺼져 글자가 칩과 겹치므로 불투명 띠(critique P2).
 */
export function topEdgePlan(reduceTransparency: boolean): 'blur' | 'band' {
  return reduceTransparency ? 'band' : 'blur';
}

/**
 * 점진 블러 층(D-237). 위치는 띠 전체 높이(칩 영역 + TOP_FADE)에 대한 비율이다. 각 층은 0~solidTo에서 다 흐리고 clearAt에서 0이 된다.
 * 층을 겹쳐 위로 갈수록 세진다: 약한 층이 띠 끝(1)까지 번져 경계선이 없고, 센 층은 상태 표시줄 근처에서만 다 흐린다.
 */
export const TOP_BLUR_LAYERS: readonly { intensity: number; solidTo: number; clearAt: number }[] = [
  { intensity: 22, solidTo: 0.5, clearAt: 1 },
  { intensity: 40, solidTo: 0.3, clearAt: 0.75 },
  { intensity: 65, solidTo: 0.1, clearAt: 0.5 },
];

/** 블러 위 옅은 바탕색(위쪽만): 상태 표시줄 시계·배터리와 칩 글자 대비를 지키는 최소량. 과하면 가리는 페이드로 돌아간다. */
export const TOP_TINT = { maxOpacity: 0.3, clearAt: 0.55 } as const;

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
