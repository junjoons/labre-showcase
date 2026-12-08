// 과목 칸(CourseTile) 색·크기·순수 계산 함수(D-552, 시안 B+).
// 낮은 채도 다섯 색(청록·호박·올리브·적갈·회청)은 녹음 빨강·과제 파랑·토론 보라·주 행동 초록과 겹치지 않는 보조 색이다.
// 앱 기존 토큰(fg2·fill·fg3)과 같은 값은 appColors에서 가져온다.
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import type { ColorScheme } from '../../theme/resolveTheme';
import type { CourseLook, CourseSlot } from './courseIcon';
import type { CourseGlyphName } from './coursePaths';

export interface CourseColor {
  readonly fg: string;
  readonly bg: string;
}

export const COURSE_COLORS = {
  light: {
    k1: { fg: '#0B7285', bg: '#E1F2F4' },
    k2: { fg: '#8C5A00', bg: '#FBEFD9' },
    k3: { fg: '#5B6713', bg: '#EEF2D8' },
    k4: { fg: '#8A4A26', bg: '#F6EAE2' },
    k5: { fg: '#4D5B70', bg: '#E8ECF1' },
    k0: { fg: APP_LIGHT.fg2, bg: APP_LIGHT.fill },
  },
  dark: {
    k1: { fg: '#66C9D6', bg: 'rgba(80,200,215,0.17)' },
    k2: { fg: '#F0B85A', bg: 'rgba(240,180,80,0.17)' },
    k3: { fg: '#C5D16E', bg: 'rgba(190,205,100,0.17)' },
    k4: { fg: '#E8A47E', bg: 'rgba(230,150,110,0.17)' },
    k5: { fg: '#AFBCD0', bg: 'rgba(170,185,210,0.17)' },
    k0: { fg: APP_DARK.fg2, bg: 'rgba(118,118,128,0.28)' },
  },
} as const satisfies Record<ColorScheme, Record<CourseSlot, CourseColor>>;

/** 검은 무대·검은 카드 안에서는 밝은 화면에서도 어둡게 표와 같은 값을 쓴다. */
export const STAGE_COURSE_COLORS: Record<CourseSlot, CourseColor> = COURSE_COLORS.dark;

/** 과목 없음 점선 칸: 바탕 투명, 점선 테두리 1.5, qmark(칸 아이콘 크기 - 1, 선 굵기 2.4). */
export const NONE_TILE = {
  bg: 'transparent',
  borderWidth: 1.5,
  iconDelta: -1,
  stroke: 2.4,
  light: {
    border: APP_LIGHT.fg3,
    fg: APP_LIGHT.fg3,
  },
  dark: {
    border: APP_DARK.fg3,
    fg: APP_DARK.fg3,
  },
  stage: {
    border: '#8E8E96',
    fg: APP_DARK.fg3,
  },
} as const;

export const TILE_SIZES = {
  chip: 30,
  row: 36,
  hero: 40,
} as const;

export type TileSize = (typeof TILE_SIZES)[keyof typeof TILE_SIZES];

export const TILE_ICON_SIZES = {
  30: 17,
  36: 19,
  40: 21,
} as const satisfies Record<TileSize, number>;

export const TILE_STROKE = 2 as const;

/** 모서리 = 칸 크기 × 0.28 (36 → 10.08을 10으로, 30 → 8.4, 40 → 11.2). */
export const TILE_RADII = {
  30: 8.4,
  36: 10,
  40: 11.2,
} as const satisfies Record<TileSize, number>;

export interface TileSpec {
  readonly size: TileSize;
  readonly radius: number;
  readonly icon: number;
  readonly stroke: number;
  readonly glyph: CourseGlyphName;
  readonly fg: string;
  readonly bg: string;
  readonly borderColor: string | null;
  readonly borderWidth: number;
  readonly dashed: boolean;
}

/** 과목 칸을 그리는 데 필요한 순수 치수·색 값을 계산한다. */
export function tileSpec(
  size: TileSize,
  look: CourseLook,
  scheme: ColorScheme,
  onStage = false,
): TileSpec {
  const radius = TILE_RADII[size];
  const baseIcon = TILE_ICON_SIZES[size];

  if (look.kind === 'none') {
    const tone = onStage ? NONE_TILE.stage : NONE_TILE[scheme];
    return {
      size,
      radius,
      icon: baseIcon + NONE_TILE.iconDelta,
      stroke: NONE_TILE.stroke,
      glyph: 'qmark',
      fg: tone.fg,
      bg: NONE_TILE.bg,
      borderColor: tone.border,
      borderWidth: NONE_TILE.borderWidth,
      dashed: true,
    };
  }

  const palette = onStage ? STAGE_COURSE_COLORS : COURSE_COLORS[scheme];
  const tone = palette[look.slot];
  return {
    size,
    radius,
    icon: baseIcon,
    stroke: TILE_STROKE,
    glyph: look.icon,
    fg: tone.fg,
    bg: tone.bg,
    borderColor: null,
    borderWidth: 0,
    dashed: false,
  };
}
