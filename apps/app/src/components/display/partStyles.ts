// 공용 부품의 스타일 값. D-257이 부품을 모았고, D-258이 확정 시안(settings-v1: 바탕·카드 A, 유리 중, 줄 아이콘 있음,
// 줄 글자 17·값 15)의 값을 입혔다. 화면에 그리는 쪽(index.tsx, input/index.tsx)과 나눠 두어 값을 시험한다.
// 색은 앱의 지금 토큰만 쓴다. 빨강은 실제 위험 동작(위험 채움 버튼·위험 줄)과 실제 오류에만.
import type { TextStyle, ViewStyle } from 'react-native';
import type { AppTheme } from '../../theme/appColors';
import type { TextVariant } from '../../theme/textStyle';
import { RADIUS, SPACE } from '../../theme/tokens';

type Colors = AppTheme;

/** 탭 첫 화면 제목(설정·녹음·이번 주): 21/700 한 줄. 34 큰 제목은 쓰지 않는다. */
export const TAB_TITLE_VARIANT: TextVariant = 'title2';

/** 하위 화면 머리띠의 가운데 제목: 17/600 한 줄. */
export function headerTitleStyle(): { variant: TextVariant; text: TextStyle; numberOfLines: 1 } {
  return { variant: 'statusLine', text: { fontWeight: '600', maxWidth: '58%' }, numberOfLines: 1 };
}

/** inset: 묶음 바탕 위 카드. chat: 대화 안 테두리 카드. panel·bubble: 읽는 면(옛 녹음 Panel, 바탕은 surface·받은 말풍선 색). */
export type CardKind = 'inset' | 'chat' | 'panel' | 'bubble';

export function cardStyle(kind: CardKind, c: Colors): ViewStyle {
  switch (kind) {
    case 'inset':
      return {
        backgroundColor: c.surface,
        borderRadius: RADIUS.row,
        paddingVertical: SPACE.m,
        paddingHorizontal: SPACE.l,
      };
    case 'chat':
      return {
        backgroundColor: c.surface,
        borderRadius: 20,
        paddingVertical: 14,
        paddingHorizontal: SPACE.l,
        borderWidth: 1,
        borderColor: c.sep,
      };
    case 'panel':
    case 'bubble':
      return {
        backgroundColor: kind === 'bubble' ? c.bubbleIn : c.surface,
        borderRadius: RADIUS.card,
        padding: SPACE.l,
        gap: 10,
      };
  }
}

/**
 * 버튼 3종: primary(주, 강조색 채움, 화면당 하나), secondary(보조, 회색 채움), destructive(위험, 빨강 채움: 확인 시트의 마지막 한 번만).
 * ghost는 3종 밖의 글자 버튼(채움 없음, 강조색 글자): 온보딩 '나중에'·'되돌리기' 같은 낮은 행동.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
/** block: 한 줄 전체 버튼. card: 카드 안에 같은 너비로 나란히(두 줄까지). inline: 글 길이만큼 왼쪽 정렬. */
export type ButtonLayout = 'block' | 'card' | 'inline';

/** 시안 .btn: 높이 50 캡슐, 17/600. */
export const BUTTON_H = 50;
/** 위험 채움 위 글자(시안 .btn.dan). */
const ON_DANGER = '#FFFFFF';

export function buttonStyle(
  o: { variant: ButtonVariant; layout: ButtonLayout; disabled?: boolean; pressed?: boolean },
  c: Colors,
): { box: ViewStyle; text: TextStyle; variant: TextVariant; numberOfLines?: number } {
  const [backgroundColor, color] =
    o.variant === 'primary'
      ? [c.accent, c.accentFg]
      : o.variant === 'secondary'
        ? [c.fill, c.fg]
        : o.variant === 'destructive'
          ? [c.destructiveFill, ON_DANGER]
          : ['transparent', c.accentText];
  const box: ViewStyle = {
    minHeight: BUTTON_H,
    borderRadius: BUTTON_H / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor,
    opacity: o.disabled ? 0.4 : o.pressed ? 0.7 : 1,
  };
  const text: TextStyle = { color, fontWeight: '600' };
  if (o.layout === 'card')
    return {
      box: { ...box, flex: 1, paddingHorizontal: SPACE.m, paddingVertical: 6 },
      text: { ...text, textAlign: 'center' },
      variant: 'statusLine',
      numberOfLines: 2,
    };
  if (o.layout === 'inline')
    return {
      box: { ...box, alignSelf: 'flex-start', paddingHorizontal: 26 },
      text,
      variant: 'statusLine',
    };
  return { box: { ...box, paddingHorizontal: SPACE.xxl }, text, variant: 'statusLine' };
}

/** 묶음 제목 15/600 회색(시안 .gl: 좌우 18, 아래 8). */
export function sectionLabelStyle(c: Colors): TextStyle {
  return { color: c.fg2, fontWeight: '600', marginBottom: SPACE.s, paddingHorizontal: 18 };
}

/** 묶음: 모서리 26 카드 + 줄 + 아래 설명 14 회색. 줄마다 아래 선을 그리고 마지막 선은 카드 밖으로 밀어 잘라 낸다. */
export function groupStyle(c: Colors): {
  card: ViewStyle;
  rows: ViewStyle;
  note: TextStyle;
  noteVariant: TextVariant;
} {
  return {
    card: { backgroundColor: c.surface, borderRadius: RADIUS.group, overflow: 'hidden' },
    rows: { marginBottom: -1 },
    note: { color: c.fg2, paddingTop: SPACE.s, paddingHorizontal: 18 },
    noteVariant: 'footnote',
  };
}

/** add: 목록 속 '추가' 줄(강조색 글자). danger: 목록 속 위험 줄(빨간 글자). */
export type RowTone = 'add' | 'danger';
/** 줄 오른쪽에 무엇이 오는지(자리 계산용). chevron: 누르는 줄의 화살표, control: 스위치 등, none: 없음. */
export type RowTrailing = 'chevron' | 'control' | 'none';

const ROW_PAD = 18;
const ROW_ICON = 22;
const ROW_ICON_GAP = 14;

export function groupRowStyle(
  o: { tone?: RowTone },
  c: Colors,
): {
  box: ViewStyle;
  iconBox: ViewStyle;
  iconSize: number;
  iconColor: string;
  main: ViewStyle;
  label: TextStyle;
  labelVariant: TextVariant;
  value: TextStyle;
  valueVariant: TextVariant;
  dateVariant: TextVariant;
  chevron: string;
} {
  const tint = o.tone === 'danger' ? c.destructive : o.tone === 'add' ? c.accentText : c.fg;
  return {
    box: { flexDirection: 'row', alignItems: 'stretch', minHeight: 56, paddingLeft: ROW_PAD },
    iconBox: { justifyContent: 'center', marginRight: ROW_ICON_GAP },
    iconSize: ROW_ICON,
    iconColor: tint,
    // 선은 아이콘 뒤 본문 칸에 그려 글자 시작점부터 시작한다.
    main: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACE.m,
      minHeight: 56,
      paddingVertical: 10,
      paddingRight: ROW_PAD,
      borderBottomWidth: 1,
      borderBottomColor: c.sep,
    },
    label: o.tone === 'add' ? { color: tint, fontWeight: '600' } : { color: tint },
    labelVariant: 'statusLine',
    value: { color: c.fg2 },
    valueVariant: 'meta',
    dateVariant: 'footnote',
    chevron: c.fg3,
  };
}

/** 회색 화살표는 들어가는 줄에만. 누를 수 없는 줄과 동작 줄(추가·위험, action: 로그아웃처럼 바로 일어나는 줄)에는 없다. */
export function rowChevron(o: { onPress: boolean; tone?: RowTone; action?: boolean }): boolean {
  return o.onPress && !o.tone && !o.action;
}

// 가장 좁은 지원 폭(375pt)에서 줄 본문 칸의 너비: 화면 좌우 20씩, 줄 좌우 18씩.
const ROW_TEXT_W = 375 - 20 * 2 - ROW_PAD * 2;
const TRAILING_W: Record<RowTrailing, number> = { chevron: 16 + 12, control: 67 + 12, none: 0 };

/** 글자 폭 어림: 한글 1em, 빈칸 0.3em, 그 밖 0.6em. */
function textWidth(s: string, size: number): number {
  let em = 0;
  for (const ch of s) em += /[가-힣]/.test(ch) ? 1 : ch === ' ' ? 0.3 : 0.6;
  return em * size;
}

/**
 * 값을 이름 오른쪽에 둘지 아래에 쌓을지. 잘리거나 넘치지 않게, 한 줄에 다 들어가지 않으면 쌓는다.
 * 큰 글자(1.3배 이상)와 stackValue 줄은 늘 쌓는다.
 */
export function rowStacks(o: {
  label: string;
  value?: string;
  fontScale: number;
  stackValue?: boolean;
  hasIcon?: boolean;
  trailing?: RowTrailing;
}): boolean {
  if (o.stackValue || o.fontScale >= 1.3) return true;
  if (!o.value) return false;
  const room =
    ROW_TEXT_W - (o.hasIcon ? ROW_ICON + ROW_ICON_GAP : 0) - TRAILING_W[o.trailing ?? 'chevron'];
  const need = (textWidth(o.label, 17) + SPACE.m + textWidth(o.value, 15)) * o.fontScale;
  return need > room;
}

/** 시트 할 일. 하나만 둔다(주 또는 위험). */
export type SheetAction = {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'destructive';
  disabled?: boolean;
};
export type SheetButton = {
  key: 'action' | 'cancel';
  label: string;
  onPress: () => void;
  variant: ButtonVariant;
  disabled?: boolean;
};

/** 시트 행동 위계: 할 일 하나(주 또는 위험) + 맨 아래 회색 취소/닫기. */
export function sheetButtons(
  action: SheetAction | undefined,
  cancel: { label: string; onPress: () => void },
): SheetButton[] {
  const out: SheetButton[] = [];
  if (action)
    out.push({
      key: 'action',
      label: action.label,
      onPress: action.onPress,
      variant: action.tone === 'destructive' ? 'destructive' : 'primary',
      disabled: action.disabled,
    });
  out.push({ key: 'cancel', label: cancel.label, onPress: cancel.onPress, variant: 'secondary' });
  return out;
}

/** 불투명 시트(뒤가 비치지 않음): 좌우·아래 8 띄움, 모서리 38, 안쪽 24, 손잡이 36×5, 제목 21/700. */
export function sheetStyle(c: Colors): {
  outer: ViewStyle;
  box: ViewStyle;
  grab: ViewStyle;
  title: TextStyle;
  titleVariant: TextVariant;
  actions: ViewStyle;
} {
  return {
    outer: { marginHorizontal: 8, marginBottom: 8 },
    box: {
      backgroundColor: c.surface,
      borderRadius: RADIUS.sheet,
      paddingTop: 10,
      paddingHorizontal: SPACE.xxl,
      paddingBottom: SPACE.xxl,
    },
    grab: {
      width: 36,
      height: 5,
      borderRadius: 3,
      alignSelf: 'center',
      backgroundColor: c.sep,
      marginBottom: 18,
    },
    title: { marginBottom: 10 },
    titleVariant: 'title2',
    actions: { gap: 10, marginTop: 22 },
  };
}

/** 되돌리기 띠: 불투명, 높이 52, 모서리 18, 테두리 1. 떠 있는 유리 층이 아니다. */
export const UNDO_BAND_H = 52;
/** 띠가 보이는 시간(6초). 지운 것은 24시간 안에 되돌릴 수 있다. */
export const UNDO_BAND_MS = 6000;

export function undoBandStyle(
  c: Colors,
  scheme: 'light' | 'dark',
  bottomInset: number,
): { box: ViewStyle; labelVariant: TextVariant; label: TextStyle; action: TextStyle } {
  return {
    box: {
      position: 'absolute',
      left: 16,
      right: 16,
      bottom: bottomInset + 4,
      minHeight: UNDO_BAND_H,
      borderRadius: RADIUS.row,
      borderWidth: 1,
      borderColor: c.sep,
      // 시안 --bandBg: 밝게는 흰 면(회색 바탕 위), 어둡게는 카드보다 한 단계 밝은 면.
      backgroundColor: scheme === 'dark' ? c.surface2 : c.surface,
      paddingLeft: 18,
      paddingRight: 6,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      shadowColor: '#000',
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
    },
    labelVariant: 'statusLine',
    label: { fontWeight: '600' },
    action: { color: c.accentText, fontWeight: '700' },
  };
}

/** 탭 바가 없는 하위 화면의 목록 끝 여백(홈 표시줄은 Screen이 처리). 띠가 떠 있으면 띠 높이 + 간격만큼 늘린다. */
export function listEndPadding(bandOn: boolean): number {
  return 32 + (bandOn ? UNDO_BAND_H + SPACE.l : 0);
}

/** accent: 상태 머리·빈 상태(옅은 강조색 타일). muted: 불러오기 실패처럼 막힌 상태(회색 타일, 빨강 없음). */
export type EmptyTone = 'accent' | 'muted';

export function emptyStateStyle(
  tone: EmptyTone,
  c: Colors,
): {
  box: ViewStyle;
  tile: ViewStyle;
  iconColor: string;
  titleVariant: TextVariant;
  descVariant: TextVariant;
  desc: TextStyle;
} {
  return {
    box: { alignItems: 'flex-start', gap: 6, paddingTop: SPACE.xs, paddingHorizontal: 2 },
    tile: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
      backgroundColor: tone === 'accent' ? c.accentSoft : c.fill,
    },
    iconColor: tone === 'accent' ? c.accentText : c.fg2,
    titleVariant: 'title2',
    descVariant: 'subhead',
    desc: { color: c.fg2 },
  };
}

/** 빨강(error)은 실제 오류에만 쓴다. 안내는 info, 끝난 일은 success, 확인이 필요한 일은 warn(옅은 노랑). */
export type NoticeTone = 'info' | 'success' | 'warn' | 'error';

/** 알림 띠: 모서리 18, 안쪽 12·16. 콘텐츠 안에 놓인다(떠 있지 않음). 행동은 같은 색 16/700 글자. */
export function noticeStyle(
  tone: NoticeTone,
  c: Colors,
): { box: ViewStyle; tint: string; alert: boolean } {
  const [backgroundColor, tint] =
    tone === 'error'
      ? [c.destructiveSoft, c.destructive]
      : tone === 'warn'
        ? [c.chkBg, c.chkFg]
        : tone === 'success'
          ? [c.accentSoft, c.accentText]
          : [c.bubbleIn, c.fg2];
  return {
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderRadius: RADIUS.row,
      paddingVertical: SPACE.m,
      paddingLeft: SPACE.l,
      paddingRight: 10,
      backgroundColor,
    },
    tint,
    alert: tone === 'error',
  };
}
