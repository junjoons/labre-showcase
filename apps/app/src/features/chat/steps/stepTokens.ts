// D-543 '라브레가 한 일' 줄·머리 줄 그림 값(확정 시안 안 A). 부품은 숫자·색을 여기서만 읽는다.
// 앱 theme과 같은 색(fg·fg2·fg3·fill·accentText)은 APP_LIGHT·APP_DARK에서 가져오고, 없는 색은 시안 글자 그대로 둔다.
import type { IconName } from '../../../components/icons';
import { APP_DARK, APP_LIGHT } from '../../../theme/appColors';
import type { ColorScheme } from '../../../theme/resolveTheme';
import type { StepIconName } from './stepLabels';

export interface StepColorSet {
  readonly fg: string;
  readonly fg2: string;
  readonly fg3: string;
  readonly fill: string;
  readonly accentText: string;
  /** 이음선 */
  readonly line: string;
  /** 빨강 글·바탕 */
  readonly dsFg: string;
  readonly dsBg: string;
  /** 보라 글·바탕 */
  readonly chgFg: string;
  readonly chgBg: string;
  /** 노랑 글·바탕 */
  readonly chkFg: string;
  readonly chkBg: string;
  /** 말풍선 받은 면 */
  readonly bubbleIn: string;
}

export const STEP_COLORS = {
  light: {
    fg: APP_LIGHT.fg,
    fg2: APP_LIGHT.fg2,
    fg3: APP_LIGHT.fg3,
    fill: APP_LIGHT.fill,
    accentText: APP_LIGHT.accentText,
    line: 'rgba(60,60,67,0.22)',
    dsFg: '#C4161C',
    dsBg: '#FDECEA',
    chgFg: '#6236C7',
    chgBg: '#F2EDFF',
    chkFg: '#7E5300',
    chkBg: '#FFF1CF',
    bubbleIn: '#F1F1F4',
  },
  dark: {
    fg: APP_DARK.fg,
    fg2: APP_DARK.fg2,
    fg3: APP_DARK.fg3,
    fill: APP_DARK.fill,
    accentText: APP_DARK.accentText,
    line: 'rgba(120,120,128,0.55)',
    dsFg: '#FF6961',
    dsBg: 'rgba(255,105,97,0.18)',
    chgFg: '#BCA6FF',
    chgBg: 'rgba(150,115,255,0.2)',
    chkFg: '#F2C14E',
    chkBg: 'rgba(242,193,78,0.16)',
    bubbleIn: '#232327',
  },
} as const satisfies Record<ColorScheme, StepColorSet>;

/** 줄 하나(안 A): 가로 = 아이콘 칸 + 간격 + 글 칸 + 간격 + 오른쪽 열, 세로 가운데. */
export const STEP_LINE = {
  minHeight: 36,
  iconCell: 20,
  icon: 16,
  iconStroke: 2,
  gap: 10,
  size: 15,
  leading: 20,
  tracking: -0.15,
  weight: '400',
  weightRunning: '600',
  rightSize: 14,
  rightLeading: 20,
  rightWeight: '400',
  subSeparator: ' · ',
  /** 아이콘 칸 가운데(왼쪽 9.5)에서 줄 위로 7 올라간 곳부터 아래로 14. 첫 줄에는 없다. */
  connector: { left: 9.5, top: -7, height: 14, width: 1 },
} as const;

/** 줄 오른쪽 글자 버튼('보기', D-549, 안 A): 높이 36, 글 15/600 accentText, 눌리는 자리 44 이상. */
export const STEP_LINE_ACTION = {
  height: 36,
  padH: 4,
  size: 15,
  weight: '600',
  leading: 20,
  hit: { top: 4, bottom: 4, left: 8, right: 8 },
  pressedOpacity: 0.7,
} as const;

/** 딱지. 글 줄간격은 글자 크기의 배수(leadingEm 1). */
export const STEP_TAG = {
  height: 24,
  padH: 8,
  radius: 7,
  size: 14,
  weight: '600',
  leadingEm: 1,
  dashWidth: 1,
} as const;

export const STEP_SPINNER = { size: 14, border: 2, durationMs: 900, reduceMotionMs: 1800 } as const;

/** 머리 줄과 오른쪽 '중지'. hit는 보이는 높이 바깥으로 넓히는 눌리는 자리. */
export const STEP_HEAD = {
  height: 36,
  size: 15,
  weight: '600',
  leading: 20,
  iconCell: 20,
  icon: 16,
  iconStroke: 2,
  iconGap: 10,
  chevron: 16,
  chevronStroke: 2,
  chevronGap: 6,
  hit: { top: 4, bottom: 4, left: 6, right: 10 },
  pressedOpacity: 0.6,
  stop: {
    height: 36,
    padH: 4,
    size: 15,
    weight: '600',
    leading: 20,
    hit: { top: 4, bottom: 4, left: 8, right: 8 },
    pressedOpacity: 0.7,
  },
} as const;

/** 접힘 줄 전체: 목록 행 간격 8에서 topPull을 당겨 5, 왼쪽 들임, 줄 목록 아래 여유. */
export const STEP_FOLD = { topPull: 3, left: 6, bottomGap: 2 } as const;

/** 움직임 값(시안). curve는 cubic-bezier 네 수. 이 카드의 부품은 정적으로 그리고, 움직임은 대화에 붙일 때 이 값을 쓴다. */
export const STEP_MOTION = {
  connector: { durationMs: 160, easing: 'ease-out' },
  lineIn: { delayMs: 100, durationMs: 300, curve: [0.16, 1, 0.3, 1], rise: 6 },
  iconSwap: { fromScale: 0.7, durationMs: 220, curve: [0.16, 1, 0.3, 1] },
  rightIn: { fromX: 4, durationMs: 240, easing: 'ease-out' },
  finish: {
    iconMs: 220,
    holdMs: 900,
    collapseMs: 340,
    collapseCurve: [0.4, 0, 0.2, 1],
    fadeMs: 200,
  },
  expand: { durationMs: 320, curve: [0.16, 1, 0.3, 1] },
  chevron: { durationMs: 220, curve: [0.16, 1, 0.3, 1] },
  enter: { delayMs: 120, durationMs: 220, curve: [0.2, 0.8, 0.2, 1], rise: 6 },
} as const;

/** 발걸음 아이콘 이름 → 앱 아이콘 이름. Record라서 StepIconName이 빠지면 타입 검사가 막는다. */
export const STEP_ICON: Record<StepIconName, IconName> = {
  lock: 'lock',
  megaphone: 'megaphone',
  'list-checks': 'list-checks',
  refresh: 'refresh',
  folder: 'folder',
  'file-text': 'file-text',
  mic: 'mic',
  'book-open': 'book-open',
  globe: 'globe',
  'calendar-plus': 'calendar-plus',
  bell: 'bell',
  hourglass: 'hourglass',
  'arrow-down-to-line': 'arrow-down-to-line',
  'circle-pause': 'circle-pause',
  shield: 'shield',
  'circle-x': 'circle-x',
  'circle-check': 'circle-check',
  'chevron-down': 'chevron-down',
};

/** 줄 모양: 도구·상태(기다림·도착)·승인 전 흐림·실패·멈춤·승인 대기 멈춤. */
export type StepLineLook = 'tool' | 'state' | 'dim' | 'fail' | 'blocked' | 'approval';

export interface StepLineColors {
  readonly label: string;
  readonly sub: string;
  readonly icon: string;
}

/** 줄 모양별 이름표·보조 글·아이콘 색. */
export function stepLineColors(scheme: ColorScheme, look: StepLineLook): StepLineColors {
  const c = STEP_COLORS[scheme];
  switch (look) {
    case 'tool':
      return { label: c.fg, sub: c.fg2, icon: c.fg2 };
    case 'state':
      return { label: c.fg2, sub: c.fg3, icon: c.fg3 };
    case 'dim':
      return { label: c.fg3, sub: c.fg3, icon: c.fg3 };
    case 'fail':
      return { label: c.fg, sub: c.fg2, icon: c.dsFg };
    case 'blocked':
      return { label: c.fg, sub: c.fg2, icon: c.chgFg };
    case 'approval':
      return { label: c.fg, sub: c.fg2, icon: c.chkFg };
  }
}

export interface StepTagColors {
  readonly bg: string;
  readonly fg: string;
  /** 노랑만 점선 테두리 색이 있다. */
  readonly border: string | null;
}

/** 딱지 색: ds 빨강, chg 보라, chk 노랑(점선 테두리). */
export function stepTagColors(scheme: ColorScheme, tone: 'ds' | 'chg' | 'chk'): StepTagColors {
  const c = STEP_COLORS[scheme];
  if (tone === 'ds') return { bg: c.dsBg, fg: c.dsFg, border: null };
  if (tone === 'chg') return { bg: c.chgBg, fg: c.chgFg, border: null };
  return { bg: c.chkBg, fg: c.chkFg, border: c.chkFg };
}

/** 위쪽 오른쪽 캡슐('작업 중'·'확인 필요', D-548, 안 A). 유리는 GlassChip 그대로 두고 check일 때만 78% 옅은 딱지 색을 얹는다. */
export const STEP_CAPSULE = {
  height: 30,
  radius: 15,
  dot: 8,
  size: 14,
  weight: '600',
  leading: 20,
  /** 393 화면 기준 '확인 필요' 캡슐 폭·오른쪽 여백·제목 캡슐과의 최소 간격. */
  checkWidth: 94,
  rightMargin: 16,
  minGap: 6,
  working: { padLeft: 12, padRight: 12, gap: 6 },
  check: { padLeft: 12, padRight: 13, gap: 7 },
  hit: { top: 7, bottom: 7, left: 6, right: 6 },
  enter: { fromScale: 0.92, durationMs: 300, curve: [0.16, 1, 0.3, 1] },
  tint: {
    light: {
      chg: 'rgba(242,237,255,0.78)',
      chk: 'rgba(255,241,207,0.78)',
    },
    dark: {
      chg: 'rgba(150,115,255,0.156)',
      chk: 'rgba(242,193,78,0.125)',
    },
  },
} as const;

export interface StepCapsuleColors {
  readonly bg: string;
  readonly fg: string;
}

/** '확인 필요' 캡슐 색(유리 위 78% 얹기 바탕 + 보라/노랑 점·글 색). */
export function stepCapsuleColors(scheme: ColorScheme, tone: 'chg' | 'chk'): StepCapsuleColors {
  const c = STEP_COLORS[scheme];
  return {
    bg: STEP_CAPSULE.tint[scheme][tone],
    fg: tone === 'chg' ? c.chgFg : c.chkFg,
  };
}
