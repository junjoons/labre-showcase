// 글자 크기 기준(docs/UI_AUDIT.md §1.2). 본문 18pt를 바닥으로 삼고(D-32에서 한 단계 올림) 13pt 미만은 두지 않는다.
// 글꼴은 지정하지 않는다(시스템 글꼴, UI_AUDIT §1.1).
type Spec = {
  size: number;
  weight: '300' | '400' | '600' | '700';
  maxScale: number;
  tracking: number; // em
  leading: number; // 행간 비율
  tabular?: boolean;
};

export const TYPE_SCALE = {
  largeTitle: { size: 35, weight: '700', maxScale: 1.3, tracking: -0.03, leading: 1.2 },
  title1: { size: 31, weight: '700', maxScale: 1.3, tracking: -0.025, leading: 1.2 },
  title2: { size: 23, weight: '700', maxScale: 1.4, tracking: -0.02, leading: 1.3 },
  headline: { size: 18, weight: '600', maxScale: 1.5, tracking: -0.01, leading: 1.35 },
  body: { size: 18, weight: '400', maxScale: 1.6, tracking: -0.01, leading: 1.4 },
  bodyStrong: { size: 18, weight: '600', maxScale: 1.6, tracking: -0.01, leading: 1.4 },
  subhead: { size: 16, weight: '400', maxScale: 1.6, tracking: -0.01, leading: 1.4 },
  sectionLabel: { size: 15, weight: '600', maxScale: 1.4, tracking: -0.01, leading: 1.35 },
  footnote: { size: 14, weight: '400', maxScale: 1.4, tracking: -0.01, leading: 1.35 },
  tag: { size: 14, weight: '600', maxScale: 1.3, tracking: -0.01, leading: 1.3 },
  timer: { size: 64, weight: '300', maxScale: 1.0, tracking: -0.01, leading: 1.2, tabular: true },
} as const satisfies Record<string, Spec>;

export type TextVariant = keyof typeof TYPE_SCALE;

/** Text·TextInput 공통 글자 스타일. tabular는 시각·날짜·숫자 칸에만 켠다. */
export function textStyle(variant: TextVariant, tabular?: boolean) {
  const s: Spec = TYPE_SCALE[variant];
  return {
    fontSize: s.size,
    fontWeight: s.weight,
    lineHeight: Math.round(s.size * s.leading),
    letterSpacing: s.size * s.tracking,
    ...((tabular ?? s.tabular) ? { fontVariant: ['tabular-nums' as const] } : {}),
  };
}

/** TextInput에 그대로 펼친다. 큰 글자를 따르되 변형의 배율 상한을 쓴다. */
export function inputTextProps(variant: TextVariant) {
  const { lineHeight: _lineHeight, ...style } = textStyle(variant);
  return {
    allowFontScaling: true,
    maxFontSizeMultiplier: TYPE_SCALE[variant].maxScale,
    style,
  };
}
