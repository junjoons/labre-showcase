import { dDay, seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import { APP_COLORS } from '../../theme/appColors';
import type { ColorScheme } from '../../theme/resolveTheme';
import type { ScheduleKind } from './scheduleKind';
import {
  compareChrono,
  scheduleDetailId,
  type ScheduleFilter,
  type ScheduleListRow,
} from './scheduleModel';
import {
  entryKind,
  formatFullDate,
  isEntryPast,
  isWeekReminder,
  scheduleRow,
  type ScheduleEntry,
} from './scheduleRow';
import { KIND_COLORS } from './scheduleTokens';

const DAY_MS = 86_400_000;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'] as const;
const DOT_KIND_ORDER: readonly ScheduleKind[] = ['assignment', 'discussion', 'event', 'reminder'];
const DAY_EMPTY_TEXT = '이날은 할 일이 없어요';

/** 월요일 시작 요일 머리 7열(D-525). */
export const CALENDAR_WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;

/** 확정 일정 화면 달력 치수·색 토큰 표(12/07 시안, D-525). */
export const CALENDAR_TOKENS = {
  monthHeader: {
    titleSize: 19,
    titleWeight: '700',
    titleLeading: 26,
    navButtonSize: 44,
    todayButtonSize: 15,
    todayButtonWeight: '600',
    todayButtonPadH: 12,
  },
  weekday: {
    size: 14,
    weight: '600',
    leading: 20,
    color: 'fg3',
  },
  grid: {
    padH: 12,
    columns: 7,
  },
  cell: {
    height: 52,
    numCircleSize: 32,
    numSize: 16,
    numWeight: '500',
    numTabular: true,
    todayColor: 'accentText',
    todayWeight: '700',
    selectedBg: 'fg',
    selectedFg: 'bg',
    selectedWeight: '700',
    selectedTodayBg: 'accent',
    selectedTodayFg: 'accentFg',
    outsideColor: 'fg3',
    outsideOpacity: 0.6,
  },
  dot: {
    maxCount: 3,
    size: 6,
    gap: 3,
    rowTop: 5,
    rowHeight: 6,
    hollowBorderWidth: 1.5,
    hollowBorderColor: 'fg3',
    dimOpacity: 0.35,
  },
  divider: {
    height: 1,
    color: 'sep',
    marginTop: 10,
    marginH: 20,
  },
} as const;

export interface CalendarDot {
  kind: ScheduleKind;
  hollow: boolean;
  dim: boolean;
}

export interface CalendarDotStyle extends CalendarDot {
  fillColor: string | null;
  borderColor: string | null;
  borderWidth: number;
  opacity: number;
}

export interface CalendarRange {
  from: string;
  to: string;
}

export interface CalendarDayHeader {
  title: string;
  sub: string;
}

export interface CalendarSelectedDay {
  ymd: string;
  header: CalendarDayHeader;
  rows: ScheduleListRow[];
  empty?: string;
}

export interface CalendarUndatedNotice {
  count: number;
  text: string;
}

export interface CalendarCellState {
  isToday: boolean;
  isSelected: boolean;
  isOutsideMonth: boolean;
}

export type CalendarColorToken = 'fg' | 'bg' | 'fg3' | 'accent' | 'accentFg' | 'accentText';

export interface CalendarCellVisual {
  circleBg: CalendarColorToken | null;
  numColor: CalendarColorToken;
  numWeight: '500' | '700';
  opacity: number;
}

export interface CalendarCell {
  ymd: string;
  day: number;
  state: CalendarCellState;
  visual: CalendarCellVisual;
  dots: CalendarDot[];
  count: number;
  a11yLabel: string;
}

export interface BuildCalendarInput {
  ym: string;
  selectedYmd: string;
  entries: readonly ScheduleEntry[];
  undated?: readonly ScheduleEntry[];
  now: Date;
  filter?: ScheduleFilter;
}

export interface CalendarModel {
  ym: string;
  title: string;
  range: CalendarRange;
  weekdays: typeof CALENDAR_WEEKDAYS;
  cells: CalendarCell[];
  selected: CalendarSelectedDay;
  undatedNotice: CalendarUndatedNotice | null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatUtcYmd(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getUTCFullYear()).padStart(4, '0')}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function parseYm(ym: string): { year: number; month: number } {
  const [yStr, mStr] = ym.split('-');
  return { year: Number(yStr), month: Number(mStr) };
}

function parseYmdParts(ymd: string): { month: number; day: number; weekday: string } {
  const d = new Date(`${ymd}T00:00:00Z`);
  return {
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: WEEK[d.getUTCDay()] ?? '',
  };
}

function entryKey(entry: ScheduleEntry): string {
  return `${isWeekReminder(entry) ? 'reminder' : 'deadline'}:${entry.id}`;
}

function isUndatedEntry(entry: ScheduleEntry): boolean {
  if (isWeekReminder(entry)) return !entry.ymd;
  return entry.undated === true || !entry.ymd;
}

function matchesFilter(entry: ScheduleEntry, filter: ScheduleFilter): boolean {
  return filter === 'all' || entryKind(entry) === filter;
}

/**
 * 달력 점의 흐림(dim) 판정(D-525):
 * - 알림: 지난 시각이면 dim
 * - 일정: 제출됐거나 지난 시각이면 dim
 * - 과제·토론: 제출된 경우에만 dim (안 낸 지난 과제·토론은 목록의 빨간 '마감 지남'과 같게 진하게 유지)
 */
function isDotEntryDim(entry: ScheduleEntry, now: Date): boolean {
  const kind = entryKind(entry);
  if (kind === 'reminder') return isEntryPast(entry, now);
  if (!isWeekReminder(entry) && entry.submitted === true) return true;
  if (kind === 'event') return isEntryPast(entry, now);
  return false;
}

/**
 * 'YYYY-MM'의 월요일 시작 7열 격자('YYYY-MM-DD' 배열, 4~6주).
 * 그 달 1일이 속한 주의 월요일부터 마지막 날이 속한 주의 일요일까지 포함한다.
 */
export function monthGrid(ym: string): string[] {
  const { year, month } = parseYm(ym);
  const firstMs = Date.UTC(year, month - 1, 1);
  const lastMs = Date.UTC(year, month, 0);

  const firstWeekday = new Date(firstMs).getUTCDay();
  const lastWeekday = new Date(lastMs).getUTCDay();
  const leadingDays = (firstWeekday + 6) % 7;
  const trailingDays = (7 - lastWeekday) % 7;

  const startMs = firstMs - leadingDays * DAY_MS;
  const endMs = lastMs + trailingDays * DAY_MS;

  const days: string[] = [];
  for (let ms = startMs; ms <= endMs; ms += DAY_MS) {
    days.push(formatUtcYmd(ms));
  }
  return days;
}

/** 'YYYY-MM'을 delta개월만큼 이동한다(±1 등 임의 정수 지원). */
export function shiftMonth(ym: string, delta: number): string {
  const { year, month } = parseYm(ym);
  const totalMonths = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (((totalMonths % 12) + 12) % 12) + 1;
  return `${String(nextYear).padStart(4, '0')}-${pad2(nextMonth)}`;
}

/** 월 격자가 덮는 날짜 범위(앞 달 끝주~다음 달 첫주 포함). getSchedule·getScheduleReminders 인자로 쓴다. */
export function monthRange(ym: string): CalendarRange {
  const grid = monthGrid(ym);
  return { from: grid[0]!, to: grid[grid.length - 1]! };
}

/** 월 머리 글('2026년 12월' 꼴). */
export function monthTitle(ym: string): string {
  const { year, month } = parseYm(ym);
  return `${year}년 ${month}월`;
}

/** '오늘' 이동 대상(서울 기준 오늘의 ym·ymd). */
export function todayTarget(now: Date): { ym: string; ymd: string } {
  const ymd = seoulYmd(now);
  return { ym: ymd.slice(0, 7), ymd };
}

/**
 * 날짜별 종류 점을 계산한다(D-525).
 * 과제·토론·일정·알림 순으로 최대 3개, 알림은 hollow=true.
 * 같은 종류가 여러 개면 모두 끝났을 때만 dim=true. 마감일 없는 항목은 제외한다.
 */
export function dayDots(
  entries: readonly ScheduleEntry[],
  filter: ScheduleFilter,
  now: Date,
): Record<string, CalendarDot[]> {
  const seen = new Set<string>();
  const byDay = new Map<string, Map<ScheduleKind, boolean>>();

  for (const entry of entries) {
    if (isUndatedEntry(entry)) continue;
    if (!matchesFilter(entry, filter)) continue;
    const key = entryKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);

    const kind = entryKind(entry);
    const dim = isDotEntryDim(entry, now);
    let kindMap = byDay.get(entry.ymd);
    if (!kindMap) {
      kindMap = new Map<ScheduleKind, boolean>();
      byDay.set(entry.ymd, kindMap);
    }
    const prevDim = kindMap.get(kind);
    // 같은 종류에 하나라도 진한 항목이 있으면 dim=false 유지
    kindMap.set(kind, prevDim === undefined ? dim : prevDim && dim);
  }

  const result: Record<string, CalendarDot[]> = {};
  for (const [ymd, kindMap] of byDay) {
    const dots: CalendarDot[] = [];
    for (const kind of DOT_KIND_ORDER) {
      const dim = kindMap.get(kind);
      if (dim === undefined) continue;
      dots.push({ kind, hollow: kind === 'reminder', dim });
      if (dots.length >= CALENDAR_TOKENS.dot.maxCount) break;
    }
    if (dots.length > 0) {
      result[ymd] = dots;
    }
  }
  return result;
}

/** 고른 날의 머리 { title, sub }: 오늘·내일·그 밖. */
export function dayHeader(ymd: string, now: Date): CalendarDayHeader {
  const diff = dDay(ymd, now);
  if (diff === 0) return { title: '오늘', sub: formatFullDate(ymd) };
  if (diff === 1) return { title: '내일', sub: formatFullDate(ymd) };
  const { month, day, weekday } = parseYmdParts(ymd);
  return { title: `${month}월 ${day}일`, sub: `${weekday}요일` };
}

/** 달력 날짜 칸 낭독 글('12월 7일 월요일, 오늘, 2개' / '없음'). */
export function dayCellA11yLabel(ymd: string, now: Date, count: number): string {
  const parts: string[] = [formatFullDate(ymd)];
  if (dDay(ymd, now) === 0) {
    parts.push('오늘');
  }
  parts.push(count > 0 ? `${count}개` : '없음');
  return parts.join(', ');
}

/** 고른 날의 행 목록(scheduleRow ctx='day')과 머리·빈 상태 글. */
export function selectDay(
  entries: readonly ScheduleEntry[],
  ymd: string,
  now: Date,
  filter: ScheduleFilter = 'all',
): CalendarSelectedDay {
  const seen = new Set<string>();
  const matched: ScheduleEntry[] = [];

  for (const entry of entries) {
    if (isUndatedEntry(entry)) continue;
    if (entry.ymd !== ymd) continue;
    if (!matchesFilter(entry, filter)) continue;
    const key = entryKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    matched.push(entry);
  }

  matched.sort(compareChrono);

  const rows: ScheduleListRow[] = matched.map((entry) => ({
    ...scheduleRow(entry, 'day', now),
    detailId: scheduleDetailId(entry),
  }));
  const header = dayHeader(ymd, now);

  return rows.length === 0 ? { ymd, header, rows, empty: DAY_EMPTY_TEXT } : { ymd, header, rows };
}

/** 마감일 없는 과제 안내 줄 정보(거르기 반영). 없으면 null. */
export function undatedNotice(
  entries: readonly ScheduleEntry[],
  filter: ScheduleFilter = 'all',
): CalendarUndatedNotice | null {
  const seen = new Set<string>();
  let count = 0;

  for (const entry of entries) {
    if (isWeekReminder(entry)) continue;
    if (!isUndatedEntry(entry)) continue;
    if (!matchesFilter(entry, filter)) continue;
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    count += 1;
  }

  if (count === 0) return null;
  return {
    count,
    text: `마감일 없는 과제 ${count}개는 목록에서 볼 수 있어요`,
  };
}

/** 날짜 칸의 순수 상태 { isToday, isSelected, isOutsideMonth }. */
export function dayCellState(
  ymd: string,
  ym: string,
  selectedYmd: string,
  now: Date,
): CalendarCellState {
  return {
    isToday: ymd === seoulYmd(now),
    isSelected: ymd === selectedYmd,
    isOutsideMonth: ymd.slice(0, 7) !== ym,
  };
}

/** 날짜 칸 상태에 따른 원 채움·숫자 색·굵기·투명도 토큰. */
export function calendarCellVisual(state: CalendarCellState): CalendarCellVisual {
  const { cell } = CALENDAR_TOKENS;
  if (state.isToday && state.isSelected) {
    return {
      circleBg: cell.selectedTodayBg,
      numColor: cell.selectedTodayFg,
      numWeight: cell.selectedWeight,
      opacity: 1,
    };
  }
  if (state.isSelected) {
    return {
      circleBg: cell.selectedBg,
      numColor: cell.selectedFg,
      numWeight: cell.selectedWeight,
      opacity: 1,
    };
  }
  if (state.isToday) {
    return {
      circleBg: null,
      numColor: cell.todayColor,
      numWeight: cell.todayWeight,
      opacity: state.isOutsideMonth ? cell.outsideOpacity : 1,
    };
  }
  if (state.isOutsideMonth) {
    return {
      circleBg: null,
      numColor: cell.outsideColor,
      numWeight: cell.numWeight,
      opacity: cell.outsideOpacity,
    };
  }
  return {
    circleBg: null,
    numColor: 'fg',
    numWeight: cell.numWeight,
    opacity: 1,
  };
}

/** 점 1개의 실제 색·테두리·투명도(scheduleTokens의 KIND_COLORS와 fg3 사용). */
export function calendarDotStyle(dot: CalendarDot, scheme: ColorScheme): CalendarDotStyle {
  const opacity = dot.dim ? CALENDAR_TOKENS.dot.dimOpacity : 1;
  if (dot.hollow) {
    return {
      ...dot,
      fillColor: null,
      borderColor: APP_COLORS[scheme].fg3,
      borderWidth: CALENDAR_TOKENS.dot.hollowBorderWidth,
      opacity,
    };
  }
  return {
    ...dot,
    fillColor: KIND_COLORS[scheme][dot.kind].fg,
    borderColor: null,
    borderWidth: 0,
    opacity,
  };
}

/** 월 달력 화면이 쓰는 전체 계산 결과를 한 번에 만든다(D-525). */
export function buildCalendar(input: BuildCalendarInput): CalendarModel {
  const { ym, selectedYmd, entries, undated, now, filter = 'all' } = input;
  const grid = monthGrid(ym);
  const dotsByDay = dayDots(entries, filter, now);

  const countByDay = new Map<string, number>();
  const seen = new Set<string>();
  for (const entry of entries) {
    if (isUndatedEntry(entry)) continue;
    if (!matchesFilter(entry, filter)) continue;
    const key = entryKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    countByDay.set(entry.ymd, (countByDay.get(entry.ymd) ?? 0) + 1);
  }

  const cells: CalendarCell[] = grid.map((ymd) => {
    const state = dayCellState(ymd, ym, selectedYmd, now);
    const visual = calendarCellVisual(state);
    const dots = dotsByDay[ymd] ?? [];
    const count = countByDay.get(ymd) ?? 0;
    const day = Number(ymd.slice(8, 10));
    return {
      ymd,
      day,
      state,
      visual,
      dots,
      count,
      a11yLabel: dayCellA11yLabel(ymd, now, count),
    };
  });

  const undatedSource = undated ?? entries;

  return {
    ym,
    title: monthTitle(ym),
    range: { from: grid[0]!, to: grid[grid.length - 1]! },
    weekdays: CALENDAR_WEEKDAYS,
    cells,
    selected: selectDay(entries, selectedYmd, now, filter),
    undatedNotice: undatedNotice(undatedSource, filter),
  };
}

export type ScheduleViewMode = 'list' | 'calendar';

export interface ViewSwitchOption {
  readonly key: ScheduleViewMode;
  readonly label: string;
  readonly icon: 'list' | 'calendar-days';
}

/** [목록|달력] 전환 캡슐의 두 버튼 정의(D-526). */
export const VIEW_SWITCH_OPTIONS: readonly ViewSwitchOption[] = [
  { key: 'list', label: '목록으로 보기', icon: 'list' },
  { key: 'calendar', label: '달력으로 보기', icon: 'calendar-days' },
];

export interface ViewSwitchTabProps {
  readonly key: ScheduleViewMode;
  readonly icon: 'list' | 'calendar-days';
  readonly selected: boolean;
  readonly accessibilityRole: 'tab';
  readonly accessibilityLabel: string;
  readonly accessibilityState: { readonly selected: boolean };
  readonly bgToken: 'fg' | 'transparent';
  readonly iconColorToken: 'bg' | 'fg2';
}

/** 현재 선택(value)에 따른 [목록|달력] 버튼의 선택·색·접근성 값(D-526). */
export function viewSwitchTabs(value: ScheduleViewMode): readonly ViewSwitchTabProps[] {
  return VIEW_SWITCH_OPTIONS.map((opt) => {
    const selected = value === opt.key;
    return {
      key: opt.key,
      icon: opt.icon,
      selected,
      accessibilityRole: 'tab',
      accessibilityLabel: opt.label,
      accessibilityState: { selected },
      bgToken: selected ? 'fg' : 'transparent',
      iconColorToken: selected ? 'bg' : 'fg2',
    };
  });
}

/** 달 이동 뒤 기본 고른 날(D-526): 이번 달이면 오늘, 그 밖의 달이면 그 달 1일. */
export function defaultSelectedYmdForMonth(ym: string, now: Date): string {
  const today = todayTarget(now);
  return ym === today.ym ? today.ymd : `${ym}-01`;
}
