// 글자 크기 기준(docs/design/liquid-glass-1109/DESIGN.md v3 위계, D-88). 본문 19, 최소 14(탭 라벨 12/600만 예외).
// 글꼴은 지정하지 않는다(시스템 글꼴, UI_AUDIT §1.1).
// 자간 규칙(사용자 11/10 [주인 지시 원문 가림]): 음수 자간은 숫자 없는 큰 제목(largeTitle·title1)에만.
// 날짜·시각이 문장이나 큰 줄에 섞이면 자간 0·비례 숫자(dateline, 또는 plain). tabular-nums는 세로 정렬 열·타이머에만.
type Spec = {
  size: number;
  weight: '300' | '400' | '500' | '600' | '700';
  maxScale: number;
  tracking: number; // em
  leading: number; // 행간 비율
  tabular?: boolean;
};

export const TYPE_SCALE = {
  largeTitle: { size: 34, weight: '700', maxScale: 1.3, tracking: -0.024, leading: 41 / 34 },
  title1: { size: 27, weight: '700', maxScale: 1.3, tracking: -0.02, leading: 34 / 27 },
  dateline: { size: 25, weight: '700', maxScale: 1.3, tracking: 0, leading: 32 / 25 },
  title2: { size: 21, weight: '700', maxScale: 1.4, tracking: -0.01, leading: 28 / 21 },
  body: { size: 19, weight: '400', maxScale: 1.6, tracking: -0.012, leading: 27 / 19 },
  bodyStrong: { size: 19, weight: '600', maxScale: 1.6, tracking: -0.012, leading: 27 / 19 },
  chatBody: { size: 17, weight: '400', maxScale: 1.6, tracking: -0.01, leading: 24 / 17 },
  chatBodyStrong: { size: 17, weight: '600', maxScale: 1.6, tracking: -0.01, leading: 24 / 17 },
  headline: { size: 18, weight: '600', maxScale: 1.5, tracking: -0.01, leading: 24 / 18 },
  statusLine: { size: 17, weight: '400', maxScale: 1.6, tracking: -0.01, leading: 24 / 17 },
  subhead: { size: 16, weight: '400', maxScale: 1.6, tracking: -0.01, leading: 23 / 16 },
  sectionLabel: { size: 15, weight: '600', maxScale: 1.4, tracking: -0.01, leading: 20 / 15 },
  meta: { size: 15, weight: '400', maxScale: 1.5, tracking: -0.01, leading: 20 / 15 },
  footnote: { size: 14, weight: '400', maxScale: 1.4, tracking: -0.01, leading: 20 / 14 },
  caption: { size: 14, weight: '500', maxScale: 1.4, tracking: -0.01, leading: 20 / 14 },
  tag: { size: 14, weight: '600', maxScale: 1.3, tracking: -0.01, leading: 1.3 },
  tabLabel: { size: 12, weight: '600', maxScale: 1.2, tracking: 0, leading: 15 / 12 },
  timer: { size: 64, weight: '300', maxScale: 1.0, tracking: 0, leading: 1.2, tabular: true },
} as const satisfies Record<string, Spec>;

export type TextVariant = keyof typeof TYPE_SCALE;

/**
 * Text·TextInput 공통 글자 스타일. tabular는 세로로 맞추는 시각 열·타이머에만 켠다.
 * plain은 날짜·시각이 섞인 문장용: 자간 0, 고정폭 숫자 없음.
 */
export function textStyle(variant: TextVariant, tabular?: boolean, plain?: boolean) {
  const s: Spec = TYPE_SCALE[variant];
  return {
    fontSize: s.size,
    fontWeight: s.weight,
    lineHeight: Math.round(s.size * s.leading),
    letterSpacing: plain ? 0 : s.size * s.tracking,
    ...(!plain && (tabular ?? s.tabular) ? { fontVariant: ['tabular-nums' as const] } : {}),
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
