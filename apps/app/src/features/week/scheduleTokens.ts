import type { IconName } from '../../components/icons';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import type { ColorScheme } from '../../theme/resolveTheme';
import type { ScheduleKind } from './scheduleKind';

export interface KindColor {
  readonly fg: string;
  readonly bg: string;
}

/**
 * 확정 일정 화면 종류 색(D-520).
 * 종류 칸·상세 딱지·거르기 칩 아이콘·달력 점에만 쓰고 행의 글자·버튼에는 쓰지 않는다.
 * 앱 기존 토큰(accentText·accentSoft·fg2·fill)과 같은 값은 그 토큰에서 가져온다.
 */
export const KIND_COLORS = {
  light: {
    assignment: { fg: '#2B62C9', bg: '#E8EFFC' },
    discussion: { fg: '#7343C9', bg: '#F1EBFD' },
    event: { fg: APP_LIGHT.accentText, bg: APP_LIGHT.accentSoft },
    reminder: { fg: APP_LIGHT.fg2, bg: APP_LIGHT.fill },
  },
  dark: {
    assignment: { fg: '#8DB6FF', bg: 'rgba(120,165,255,0.18)' },
    discussion: { fg: '#C2A8FF', bg: 'rgba(160,120,255,0.2)' },
    event: { fg: APP_DARK.accentText, bg: APP_DARK.accentSoft },
    reminder: { fg: APP_DARK.fg2, bg: APP_DARK.fill },
  },
} as const satisfies Record<ColorScheme, Record<ScheduleKind, KindColor>>;

/** 일정 화면 상태·선택 색(D-520): 급함 주황(ddFg), 지난 마감 빨강(overdue), 초록 글자(accentText), 선택 거르기 칩(fg/bg). */
export const SCHEDULE_COLORS = {
  light: {
    ddFg: APP_LIGHT.ddFg,
    overdue: '#C62828',
    accentText: APP_LIGHT.accentText,
    chipSelectedBg: APP_LIGHT.fg,
    chipSelectedFg: APP_LIGHT.bg,
  },
  dark: {
    ddFg: APP_DARK.ddFg,
    overdue: '#E5484D',
    accentText: APP_DARK.accentText,
    chipSelectedBg: APP_DARK.fg,
    chipSelectedFg: APP_DARK.bg,
  },
} as const satisfies Record<
  ColorScheme,
  {
    readonly ddFg: string;
    readonly overdue: string;
    readonly accentText: string;
    readonly chipSelectedBg: string;
    readonly chipSelectedFg: string;
  }
>;

/** 종류별 선 아이콘(선 굵기 2, 칸 안 19). */
export const KIND_ICON = {
  assignment: 'file-text',
  discussion: 'messages',
  event: 'calendar',
  reminder: 'bell',
} as const satisfies Record<ScheduleKind, IconName>;

/** 36x36 종류 칸과 완료 체크 배지 크기(D-520). */
export const TILE = {
  size: 36,
  radius: 10,
  icon: 19,
  stroke: 2,
  badge: 18,
  badgeIcon: 12,
  badgeStroke: 3,
  badgeOffset: -4,
  ring: 2,
} as const;

/** 일정 목록 행 치수·글자 크기(D-520). */
export const ROW_TOKENS = {
  minHeight: 66,
  padV: 11,
  padH: 20,
  gap: 12,
  titleSize: 17,
  titleWeight: '600',
  titleLeading: 22,
  subSize: 14,
  subLeading: 19,
  rightMinW: 66,
  rightGap: 2,
  l1Size: 15,
  l1Leading: 20,
  l2Size: 14,
  l2Leading: 18,
  sepLeft: 68,
} as const;

/** 일정 화면 바깥 여백(D-523). 아래 여백은 TAB_BAR_CLEARANCE + bottomExtra. */
export const SCREEN_TOKENS = {
  padTop: 6,
  bottomExtra: 32,
} as const;

/** 일정 화면 머리·요약 줄 치수(D-523). 제목은 공용 TAB_TITLE_VARIANT(21/700 줄간격 28). */
export const HEADER_TOKENS = {
  padH: 20,
  summaryTop: 2,
  summarySize: 15,
  summaryLeading: 20,
  summaryEmphasisWeight: '600',
} as const;

/** 일정 행 추가 치수(ROW_TOKENS를 유지한 채 줄 수·굵기·흐림·구분선 값을 고정, D-523). */
export const ROW_STYLE_TOKENS = {
  sepHeight: 1,
  titleMaxLines: 2,
  subMaxLines: 1,
  subTop: 2,
  subWeight: '400',
  kindWordWeight: '600',
  l1Weight: '600',
  l1MutedWeight: '500',
  l2Weight: '400',
  l2DoneWeight: '600',
  pastTileOpacity: 0.55,
} as const;

/** 안 낸 지난 마감 '마감 지남' 딱지(D-523). */
export const OVERDUE_TAG_TOKENS = {
  height: 24,
  padH: 7,
  radius: 7,
  fontSize: 14,
  fontWeight: '600',
  fg: '#FFFFFF',
} as const;

/** 묶음 머리 치수(D-523). */
export const SECTION_TOKENS = {
  padTop: 22,
  padH: 20,
  padBottom: 6,
  gap: 8,
  titleSize: 17,
  titleWeight: '700',
  titleLeading: 22,
  subSize: 15,
  subLeading: 20,
} as const;

/** 끝난 것 접힘 버튼 치수(D-523). 아래 화살표는 chevron-right를 90도 돌려 쓰고 펼치면 180도 더 돌린다. */
export const ENDED_TOKENS = {
  marginTop: 8,
  minHeight: 48,
  padH: 20,
  labelSize: 15,
  labelWeight: '600',
  labelLeading: 20,
  chevronSize: 18,
  chevronClosedDeg: '90deg',
  chevronOpenDeg: '270deg',
} as const;

/** 거르기 칩 줄과 칩 치수(D-523). 칩 높이 34 + 위아래 hitSlop 5×2 = 터치 44. */
export const CHIP_TOKENS = {
  padTop: 16,
  padH: 20,
  padBottom: 6,
  gap: 8,
  height: 34,
  padLeft: 10,
  padRight: 12,
  allPadH: 13,
  radius: 999,
  fontSize: 14,
  fontWeight: '600',
  iconSize: 15,
  iconStroke: 2.2,
  iconGap: 5,
  hitSlopV: 5,
  hitSlopH: 2,
} as const;

/** 빈 화면 치수(D-523). */
export const EMPTY_TOKENS = {
  padTop: 46,
  padH: 28,
  padBottom: 24,
  iconBox: 56,
  iconRadius: 16,
  iconSize: 28,
  iconStroke: 2.2,
  titleTop: 14,
  titleSize: 19,
  titleWeight: '700',
  titleLeading: 26,
  bodyTop: 6,
  bodySize: 15,
  bodyLeading: 22,
  bodyMaxW: 290,
  buttonTop: 18,
  buttonHeight: 44,
  buttonPadH: 20,
  buttonTextSize: 15,
  buttonTextWeight: '600',
} as const;

/** 마지막 확인 줄 치수(D-523). */
export const FOOTER_TOKENS = {
  padTop: 18,
  padH: 20,
  fontSize: 14,
  leading: 20,
} as const;

/** [목록|달력] 유리 전환 캡슐 치수(12/07 시안, D-526). 버튼 높이 34 + 위아래 hitSlop 5×2 = 터치 44. */
export const VIEW_SWITCH_TOKENS = {
  rightOffset: 16,
  height: 40,
  radius: 999,
  padding: 3,
  buttonWidth: 46,
  buttonHeight: 34,
  buttonRadius: 999,
  iconSize: 20,
  iconStroke: 2,
  hitSlopV: 5,
} as const;

/** 달력 화면 추가 치수(CALENDAR_TOKENS 외 화면 조립 값, D-526). */
export const CALENDAR_VIEW_TOKENS = {
  monthHeaderPadTop: 12,
  monthHeaderPadRight: 8,
  monthHeaderPadBottom: 4,
  navIconSize: 20,
  weekdayPadV: 4,
  cellPressRadius: 10,
  dayHeaderTop: 16,
  dayEmptySize: 15,
  dayEmptyLeading: 20,
  dayEmptyPadH: 20,
  dayEmptyPadV: 12,
  undatedPadV: 10,
} as const;
