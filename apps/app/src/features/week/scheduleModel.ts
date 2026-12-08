import { dDay, seoulYmd, weekStart } from '../../../../../packages/shared/src/date/seoul';
import type { DeadlineItem, OverdueSummary, WeekReminder } from '../../data/types';
import { isRemaining } from './remaining';
import { scheduleKind, type ScheduleKind } from './scheduleKind';
import {
  entryKind,
  formatFullDate,
  isWeekReminder,
  scheduleRow,
  type ScheduleEntry,
  type ScheduleRow,
  type ScheduleRowContext,
} from './scheduleRow';

const DAY_MS = 86_400_000;
const ENDED_WINDOW_DAYS = 7;

export type ScheduleFilter = 'all' | ScheduleKind;
export type ScheduleSectionKey = 'overdue' | 'today' | 'week' | 'next' | 'undated';
export type ScheduleSectionTone = 'normal' | 'warn';

export interface ScheduleListRow extends ScheduleRow {
  /** 상세 화면(/deadline/<id>)으로 넘길 id. 알림은 'reminder:<YYYY-MM-DD>:<routineId>'. */
  detailId: string;
}

/** 상세 화면(/deadline/<id>)에 넘길 id를 만든다(D-523). 알림은 'reminder:<YYYY-MM-DD>:<routineId>'. */
export function scheduleDetailId(entry: ScheduleEntry): string {
  return isWeekReminder(entry) ? `reminder:${entry.ymd}:${entry.routineId}` : entry.id;
}

/** 행을 눌렀을 때 이동할 상세 경로(/deadline/<id>). */
export function scheduleDetailHref(row: Pick<ScheduleListRow, 'detailId'>): `/deadline/${string}` {
  return `/deadline/${row.detailId}`;
}

function toListRow(entry: ScheduleEntry, ctx: ScheduleRowContext, now: Date): ScheduleListRow {
  return {
    ...scheduleRow(entry, ctx, now),
    detailId: scheduleDetailId(entry),
  };
}

export interface ScheduleSection {
  key: ScheduleSectionKey;
  title: string;
  sub: string;
  tone: ScheduleSectionTone;
  rows: ScheduleListRow[];
  moreLabel?: string;
  moreCount?: number;
}

export interface ScheduleEnded {
  count: number;
  label: string;
  rows: ScheduleListRow[];
}

export interface ScheduleSummary {
  left: number;
  dueToday: number;
}

export interface SummaryPart {
  text: string;
  emphasis: boolean;
}

export interface ScheduleEmpty {
  show: boolean;
  title: string;
  body: string;
  showAllButton: boolean;
}

export interface BuildScheduleInput {
  overdue: OverdueSummary;
  items: readonly DeadlineItem[];
  undated: readonly DeadlineItem[];
  reminders: readonly WeekReminder[];
  now: Date;
  filter?: ScheduleFilter;
}

export interface ScheduleModel {
  sections: ScheduleSection[];
  ended: ScheduleEnded;
  summary: ScheduleSummary;
  summaryText: string;
  summaryParts: SummaryPart[];
  empty: ScheduleEmpty;
}

const ENDED_SUFFIX = {
  all: '낸 과제와 지난 알림',
  assignment: '낸 과제',
  discussion: '낸 토론',
  event: '지난 일정',
  reminder: '지난 알림',
} as const satisfies Record<ScheduleFilter, string>;

const EMPTY_FILTER_TITLE = {
  assignment: '과제가 없어요',
  discussion: '토론이 없어요',
  event: '일정이 없어요',
  reminder: '알림이 없어요',
} as const satisfies Record<ScheduleKind, string>;

function addDaysYmd(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function formatMonthDay(ymd: string): string {
  const [, m, d] = ymd.split('-');
  return `${Number(m)}/${Number(d)}`;
}

function formatRange(fromYmd: string, toYmd: string): string {
  if (fromYmd === toYmd) return formatMonthDay(fromYmd);
  return `${formatMonthDay(fromYmd)} – ${formatMonthDay(toYmd)}`;
}

function matchesFilter(entry: ScheduleEntry, filter: ScheduleFilter): boolean {
  return filter === 'all' || entryKind(entry) === filter;
}

function effectiveTime(entry: ScheduleEntry): string {
  return entry.time || '23:59';
}

/** 시각 오름차순(같은 시각이면 과제·토론·일정 먼저, 알림 나중). */
export function compareChrono(a: ScheduleEntry, b: ScheduleEntry): number {
  const byDay = a.ymd.localeCompare(b.ymd);
  if (byDay !== 0) return byDay;
  const byTime = effectiveTime(a).localeCompare(effectiveTime(b));
  if (byTime !== 0) return byTime;
  return (isWeekReminder(a) ? 1 : 0) - (isWeekReminder(b) ? 1 : 0);
}

/** 끝난 것: 최근 날짜·시각 먼저(같은 시각이면 과제·토론·일정 먼저, 알림 나중). */
function compareEnded(a: ScheduleEntry, b: ScheduleEntry): number {
  const byDay = b.ymd.localeCompare(a.ymd);
  if (byDay !== 0) return byDay;
  const byTime = effectiveTime(b).localeCompare(effectiveTime(a));
  if (byTime !== 0) return byTime;
  return (isWeekReminder(a) ? 1 : 0) - (isWeekReminder(b) ? 1 : 0);
}

function buildSummary(
  items: readonly DeadlineItem[],
  todayYmd: string,
  thisSunday: string,
  now: Date,
): { summary: ScheduleSummary; summaryText: string; summaryParts: SummaryPart[] } {
  let left = 0;
  let dueToday = 0;

  for (const item of items) {
    if (item.undated || !item.ymd || item.submitted === true) continue;
    if (item.ymd < todayYmd || item.ymd > thisSunday) continue;
    if (!isRemaining({ ymd: item.ymd, time: item.time || '23:59' }, now)) continue;
    left += 1;
    const kind = scheduleKind(item);
    if (dDay(item.ymd, now) === 0 && (kind === 'assignment' || kind === 'discussion')) {
      dueToday += 1;
    }
  }

  let summaryText: string;
  let summaryParts: SummaryPart[];
  if (left === 0) {
    summaryText = '이번 주 남은 할 일 없음';
    summaryParts = [{ text: summaryText, emphasis: false }];
  } else if (dueToday === 0) {
    summaryText = `이번 주 남은 할 일 ${left}개`;
    summaryParts = [{ text: summaryText, emphasis: false }];
  } else {
    const head = `이번 주 남은 할 일 ${left}개 · `;
    const tail = `오늘 마감 ${dueToday}개`;
    summaryText = head + tail;
    summaryParts = [
      { text: head, emphasis: false },
      { text: tail, emphasis: true },
    ];
  }

  return { summary: { left, dueToday }, summaryText, summaryParts };
}

/**
 * 확정 일정 목록의 묶음 순서·행 모델·끝난 것·요약 줄·빈 화면 글을 계산한다(D-521).
 * 시간 기준은 서울 날짜이며 now 인자만 사용한다.
 */
export function buildSchedule(input: BuildScheduleInput): ScheduleModel {
  const { overdue, items, undated, reminders, now, filter = 'all' } = input;

  const todayYmd = seoulYmd(now);
  const thisMonday = weekStart(now);
  const tomorrowYmd = addDaysYmd(todayYmd, 1);
  const thisSunday = addDaysYmd(thisMonday, 6);
  const nextMonday = addDaysYmd(thisMonday, 7);
  const nextSunday = addDaysYmd(thisMonday, 13);
  const endedStartYmd = addDaysYmd(todayYmd, -ENDED_WINDOW_DAYS);

  // 요약 줄은 거르기 칩과 상관없이 전체 기준(알림 제외, 미제출·이번 주 일요일까지).
  const { summary, summaryText, summaryParts } = buildSummary(items, todayYmd, thisSunday, now);

  const overdueIds = new Set(overdue.items.map((item) => item.id));
  const filteredOverdue = overdue.items.filter((item) => matchesFilter(item, filter));

  const todayEntries: ScheduleEntry[] = [];
  const weekEntries: ScheduleEntry[] = [];
  const nextEntries: ScheduleEntry[] = [];
  const endedEntries: ScheduleEntry[] = [];

  for (const item of items) {
    if (item.undated || !item.ymd) continue;
    if (!matchesFilter(item, filter)) continue;

    if (item.ymd === todayYmd) {
      if (overdueIds.has(item.id)) continue;
      todayEntries.push(item);
    } else if (item.ymd >= tomorrowYmd && item.ymd <= thisSunday) {
      weekEntries.push(item);
    } else if (item.ymd >= nextMonday && item.ymd <= nextSunday) {
      nextEntries.push(item);
    } else if (item.ymd >= endedStartYmd && item.ymd < todayYmd) {
      // 안 낸 지난 마감(과제·토론)은 끝난 것이 아니라 지난 마감에 들어간다.
      if (item.submitted === true || scheduleKind(item) === 'event') {
        endedEntries.push(item);
      }
    }
  }

  for (const rem of reminders) {
    if (!rem.ymd) continue;
    if (!matchesFilter(rem, filter)) continue;

    if (rem.ymd === todayYmd) {
      todayEntries.push(rem);
    } else if (rem.ymd >= tomorrowYmd && rem.ymd <= thisSunday) {
      weekEntries.push(rem);
    } else if (rem.ymd >= nextMonday && rem.ymd <= nextSunday) {
      nextEntries.push(rem);
    } else if (rem.ymd >= endedStartYmd && rem.ymd < todayYmd) {
      endedEntries.push(rem);
    }
  }

  todayEntries.sort(compareChrono);
  weekEntries.sort(compareChrono);
  nextEntries.sort(compareChrono);
  endedEntries.sort(compareEnded);

  const filteredUndated = undated.filter((item) => matchesFilter(item, filter));

  const sections: ScheduleSection[] = [];

  if (filteredOverdue.length > 0) {
    const overdueCount =
      filter === 'all' ? Math.max(overdue.total, filteredOverdue.length) : filteredOverdue.length;
    const moreCount = filter === 'all' ? Math.max(0, overdueCount - filteredOverdue.length) : 0;
    sections.push({
      key: 'overdue',
      title: '지난 마감',
      sub: `안 낸 것 ${overdueCount}`,
      tone: 'warn',
      rows: filteredOverdue.map((item) => toListRow(item, 'overdue', now)),
      ...(moreCount > 0 ? { moreLabel: `외 ${moreCount}개 더`, moreCount } : {}),
    });
  }

  if (todayEntries.length > 0) {
    sections.push({
      key: 'today',
      title: '오늘',
      sub: formatFullDate(todayYmd),
      tone: 'normal',
      rows: todayEntries.map((entry) => toListRow(entry, 'today', now)),
    });
  }

  if (weekEntries.length > 0) {
    sections.push({
      key: 'week',
      title: '이번 주',
      sub: formatRange(tomorrowYmd, thisSunday),
      tone: 'normal',
      rows: weekEntries.map((entry) => toListRow(entry, 'week', now)),
    });
  }

  if (nextEntries.length > 0) {
    sections.push({
      key: 'next',
      title: '다음 주',
      sub: formatRange(nextMonday, nextSunday),
      tone: 'normal',
      rows: nextEntries.map((entry) => toListRow(entry, 'next', now)),
    });
  }

  if (filteredUndated.length > 0) {
    sections.push({
      key: 'undated',
      title: '마감일 없음',
      sub: 'LMS에 날짜가 없는 과제',
      tone: 'normal',
      rows: filteredUndated.map((item) => toListRow(item, 'undated', now)),
    });
  }

  const endedRows = endedEntries.map((entry) => toListRow(entry, 'ended', now));
  const ended: ScheduleEnded = {
    count: endedRows.length,
    label: endedRows.length > 0 ? `끝난 것 ${endedRows.length} · ${ENDED_SUFFIX[filter]}` : '',
    rows: endedRows,
  };

  let empty: ScheduleEmpty;
  if (sections.length === 0 && ended.count === 0) {
    if (filter === 'all') {
      empty = {
        show: true,
        title: '이번 주 할 일이 없어요',
        body: '새 과제나 공지가 올라오면 무엇을 해야 하는지 정리해서 여기에 올려 둘게요.',
        showAllButton: false,
      };
    } else {
      empty = {
        show: true,
        title: EMPTY_FILTER_TITLE[filter],
        body: '',
        showAllButton: true,
      };
    }
  } else {
    empty = { show: false, title: '', body: '', showAllButton: false };
  }

  return {
    sections,
    ended,
    summary,
    summaryText,
    summaryParts,
    empty,
  };
}
