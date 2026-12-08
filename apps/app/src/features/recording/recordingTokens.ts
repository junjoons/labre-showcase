// 확정 시안 B+ 녹음 화면 값 표(D-552): 녹음 전 목록·녹음 중 무대·멈춤·끝난 뒤 저장 카드·빈 화면.
// 뒤 화면 카드(R-j·R-k·R-l·R-m)는 이 상수를 가져다 쓰고 숫자를 직접 쓰지 않는다.
// 어두운 화면/검은 무대 색 중 APP_DARK와 같은 값(fg·fg2·fg3·accentText·recFg·surface)은 appColors에서 가져온다.
import { APP_DARK, type AppTheme } from '../../theme/appColors';
import { TILE_SIZES } from './courseTokens';

export type RecordingColorToken = keyof AppTheme;

/** 녹음 화면 큰 제목 치수(tracking은 em). */
export const TITLE = {
  size: 32,
  leading: 38,
  weight: '700',
  tracking: -0.02,
} as const;

/** 아래 녹음·멈춤·중요 표시 버튼 띠(도크) 치수·모핑·그라데이션·그림자. */
export const DOCK = {
  main: 84,
  core: 62,
  stopCore: 30,
  stopRadius: 9,
  side: 58,
  sideLift: 13,
  labelGap: 8,
  label: {
    size: 14,
    weight: '500',
    leading: 18,
  },
  slotWidth: 112,
  morphMs: 260,
  morphBezier: [0.2, 0.8, 0.2, 1],
  pressScale: 0.95,
  coreGradient: {
    light: ['#D9382C', '#B0201A'],
    dark: ['#FF5E52', '#DE3328'],
  },
  coreShadow: {
    offsetY: 6,
    radius: 14,
  },
} as const;

const STAGE_INK = {
  light: '#141417',
  dark: APP_DARK.surface,
} as const;

/** 녹음 중·일시정지 검은 무대 치수·색·파형·트랙·중요 표시 칩·과목 칩. */
export const STAGE = {
  inset: 12,
  radius: 38,
  ink: STAGE_INK,
  pad: {
    top: 58,
    x: 20,
    bottom: 22,
  },
  topRow: {
    top: 18,
    left: 16,
    right: 22,
  },
  glow: {
    color: 'rgba(255,69,58,0.34)',
    w: 560,
    h: 420,
    topPct: -34,
    breathMs: 2800,
  },
  timer: {
    size: 84,
    leading: 92,
    weight: '200',
    color: '#FFFFFF',
    pausedColor: 'rgba(255,255,255,0.45)',
  },
  sub: {
    size: 14,
    leading: 20,
    color: APP_DARK.fg3,
    marginTop: 2,
  },
  reason: {
    size: 15,
    leading: 21,
    color: APP_DARK.fg2,
    marginTop: 6,
  },
  live: {
    size: 15,
    weight: '700',
    color: APP_DARK.recFg,
    pausedColor: APP_DARK.fg2,
    dot: 9,
    dotPausedColor: APP_DARK.fg3,
    gap: 7,
  },
  shadow: {
    light: {
      offsetY: 22,
      radius: 44,
      color: '#000000',
      opacity: 0.42,
    },
    darkBorder: {
      width: 1,
      color: 'rgba(255,255,255,0.09)',
    },
  },
  wave: {
    h: 84,
    step: 5.5,
    bar: 3,
    barRadius: 1.5,
    minBar: 3,
    top: 16,
    ampPad: 4,
    playheadAt: 0.7,
    dotRadius: 1.4,
    past: APP_DARK.recFg,
    pausedPast: 'rgba(255,255,255,0.38)',
    future: 'rgba(255,255,255,0.3)',
    playhead: {
      stroke: 2,
      color: APP_DARK.recFg,
      paused: 'rgba(255,255,255,0.5)',
      headRadius: 4,
    },
    pin: {
      line: 'rgba(255,255,255,0.3)',
      flag: APP_DARK.recFg,
      w: 8,
      h: 6.4,
    },
    marginTop: 18,
  },
  track: {
    marginTop: 20,
    h: 4,
    radius: 2,
    bg: 'rgba(255,255,255,0.16)',
    fill: 'rgba(255,255,255,0.34)',
    dot: 12,
    dotRing: 2,
    dotTop: -4,
    dotColor: APP_DARK.recFg,
    label: {
      size: 14,
      leading: 18,
      color: APP_DARK.fg3,
      nowColor: APP_DARK.fg,
      marginTop: 9,
    },
  },
  chips: {
    marginTop: 18,
    gap: 8,
    h: 32,
    padX: 11,
    bg: 'rgba(255,255,255,0.1)',
    size: 14,
    color: APP_DARK.fg,
    flag: 14,
    flagColor: APP_DARK.recFg,
    max: 4,
  },
  hint: {
    size: 15,
    leading: 21,
    color: APP_DARK.fg2,
    marginTop: 16,
  },
  courseChip: {
    h: 38,
    padL: 4,
    padR: 10,
    gap: 8,
    bg: 'rgba(255,255,255,0.09)',
    size: 15,
    weight: '600',
    color: APP_DARK.fg,
    noneColor: APP_DARK.fg2,
    nameMax: 168,
    chev: 16,
    chevStroke: 2.2,
    chevColor: APP_DARK.fg3,
    hitSlop: 3,
  },
} as const;

/** 목록 맨 위 검은 최근 녹음 카드. */
export const HERO = {
  marginTop: 14,
  marginX: 12,
  marginBottom: 4,
  radius: 28,
  ink: STAGE.ink,
  pad: {
    y: 18,
    x: 20,
  },
  tile: TILE_SIZES.hero,
  gap: 12,
  title: {
    size: 19,
    leading: 25,
    weight: '700',
    color: '#FFFFFF',
  },
  sub: {
    size: 15,
    leading: 20,
    color: APP_DARK.fg2,
    marginTop: 1,
  },
  chev: {
    size: 18,
    color: APP_DARK.fg3,
  },
  wave: {
    h: 34,
    top: 10,
    step: 4,
    bar: 2.4,
    fill: 'rgba(255,255,255,0.42)',
    marginTop: 14,
    pin: APP_DARK.recFg,
    pinLineOpacity: 0.6,
  },
  status: {
    marginTop: 12,
    size: 14,
    leading: 19,
    weight: '600',
    color: APP_DARK.accentText,
    errColor: APP_DARK.recFg,
    barH: 5,
    barBg: 'rgba(255,255,255,0.14)',
    barFill: APP_DARK.accentText,
    gap: 10,
  },
} as const;

/** 녹음 목록 줄. */
export const ROW = {
  padY: 14,
  padX: 20,
  gap: 12,
  tile: TILE_SIZES.row,
  title: {
    size: 17,
    leading: 22,
    weight: '600',
  },
  sub: {
    size: 15,
    leading: 20,
    marginTop: 2,
    colorToken: 'fg2' satisfies RecordingColorToken,
  },
  status: {
    marginTop: 6,
    size: 14,
    leading: 19,
    gap: 6,
    progressToken: 'fg2' satisfies RecordingColorToken,
    doneToken: 'accentText' satisfies RecordingColorToken,
    doneWeight: '600',
    errorToken: 'destructive' satisfies RecordingColorToken,
    errorWeight: '600',
  },
  bar: {
    h: 4,
    maxW: 120,
    radius: 2,
    marginLeft: 4,
  },
  retry: {
    h: 36,
    padX: 14,
    size: 15,
    weight: '600',
    marginTop: 10,
    hit: 4,
    bgToken: 'fill' satisfies RecordingColorToken,
  },
  chev: {
    size: 18,
    colorToken: 'fg3' satisfies RecordingColorToken,
  },
  sepLeft: 68,
  listTop: 6,
} as const;

/** 녹음 빈 화면. */
export const EMPTY = {
  padX: 28,
  title: {
    size: 25,
    leading: 32,
    weight: '700',
  },
  lead: {
    size: 16,
    leading: 23,
    marginTop: 6,
    colorToken: 'fg2' satisfies RecordingColorToken,
  },
  listTop: 22,
  listGap: 16,
  itemGap: 14,
  box: {
    size: 40,
    radius: 12,
    icon: 20,
    iconColor: APP_DARK.recFg,
    ink: STAGE.ink,
  },
  itemTitle: {
    size: 17,
    leading: 22,
    weight: '600',
  },
  itemSub: {
    size: 15,
    leading: 21,
    marginTop: 1,
    colorToken: 'fg2' satisfies RecordingColorToken,
  },
  mine: {
    marginTop: 26,
    text: {
      size: 15,
      leading: 21,
    },
    cols: 5,
    gap: 4,
    rowTop: 10,
    tile: TILE_SIZES.row,
    labelSize: 14,
    labelLeading: 18,
    labelGap: 6,
  },
} as const;

/** 끝난 뒤 저장 카드. */
export const SAVED = {
  marginTop: 18,
  radius: 28,
  pad: {
    y: 18,
    x: 20,
  },
  tile: TILE_SIZES.hero,
  name: {
    size: 17,
    leading: 22,
    weight: '700',
    color: '#FFFFFF',
  },
  time: {
    size: 14,
    leading: 20,
    color: APP_DARK.fg2,
  },
  big: {
    size: 48,
    leading: 56,
    weight: '200',
    marginTop: 2,
  },
  wave: {
    h: 40,
    top: 10,
    step: 4,
    bar: 2.4,
    fill: 'rgba(255,255,255,0.45)',
    marginTop: 10,
  },
  up: {
    marginTop: 12,
    size: 15,
    leading: 20,
    color: APP_DARK.fg2,
    gap: 10,
    barH: 6,
    barRadius: 3,
    barBg: 'rgba(255,255,255,0.16)',
    barFill: APP_DARK.accentText,
  },
} as const;

/** 과목 선택 캡슐. */
export const PILL = {
  h: 44,
  padL: 7,
  padR: 16,
  gap: 8,
  tile: TILE_SIZES.chip,
  size: 16,
  weight: '600',
  selectedBg: 'fg' satisfies RecordingColorToken,
  selectedFg: 'bg' satisfies RecordingColorToken,
} as const;
