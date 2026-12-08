import { dDay } from '../../../../../packages/shared/src/date/seoul';
import type { DeadlineItem, WeekReminder } from '../../data/types';
import { isRemaining } from './remaining';
import { kindWord, scheduleKind, type ScheduleKind } from './scheduleKind';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'] as const;

const REMINDER_TAIL = {
  once: '한 번',
  recurring: '반복',
  event: '마감 전',
} as const satisfies Record<WeekReminder['trigger'], string>;

export type ScheduleEntry = DeadlineItem | WeekReminder;

export type ScheduleRowContext =
  'overdue' | 'today' | 'week' | 'next' | 'undated' | 'ended' | 'day';

export type SubTailTone = 'fg3' | 'chgFg' | 'chkFg';

export type RightTone = 'normal' | 'urgent' | 'muted' | 'overdue' | 'done';

export interface ScheduleRowSubParts {
  kindWord: string;
  course?: string;
  tail?: string;
  tailTone?: SubTailTone;
}

export interface ScheduleRowRight {
  l1: string;
  l2?: string;
  tag?: string;
  tone: RightTone;
}

export interface ScheduleRow {
  key: string;
  id: string;
  kind: ScheduleKind;
  title: string;
  subParts: ScheduleRowSubParts;
  right: ScheduleRowRight;
  past: boolean;
  done: boolean;
  a11yLabel: string;
}

export function isWeekReminder(entry: ScheduleEntry): entry is WeekReminder {
  return 'routineId' in entry && 'trigger' in entry;
}

export function entryKind(entry: ScheduleEntry): ScheduleKind {
  return isWeekReminder(entry) ? 'reminder' : scheduleKind(entry);
}

function parseYmd(ymd: string): { month: number; day: number; weekday: string } {
  const s = new Date(`${ymd}T00:00:00Z`);
  return {
    month: s.getUTCMonth() + 1,
    day: s.getUTCDate(),
    weekday: WEEK[s.getUTCDay()] ?? '',
  };
}

/** '목 12/10' 꼴 */
export function formatShortDate(ymd: string): string {
  const { month, day, weekday } = parseYmd(ymd);
  return `${weekday} ${month}/${day}`;
}

/** '12월 7일 월요일' 꼴 */
export function formatFullDate(ymd: string): string {
  const { month, day, weekday } = parseYmd(ymd);
  return `${month}월 ${day}일 ${weekday}요일`;
}

function formatKoreanTime(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (hStr === undefined || mStr === undefined || Number.isNaN(h) || Number.isNaN(m)) return '';
  return m === 0 ? `${h}시` : `${h}시 ${m}분`;
}

function actionWord(kind: ScheduleKind): '마감' | '시작' | '알림' {
  if (kind === 'reminder') return '알림';
  if (kind === 'event') return '시작';
  return '마감';
}

export function isEntryPast(entry: ScheduleEntry, now: Date): boolean {
  if (isWeekReminder(entry)) {
    const atMs = Date.parse(entry.at);
    if (!Number.isNaN(atMs)) return atMs < now.getTime();
    return !isRemaining({ ymd: entry.ymd, time: entry.time || '23:59' }, now);
  }
  if (entry.undated || !entry.ymd) return false;
  return !isRemaining({ ymd: entry.ymd, time: entry.time || '23:59' }, now);
}

function tagFlag(tag: DeadlineItem['tag']): { text: string; tone: SubTailTone } | undefined {
  if (tag === '변경') return { text: '변경', tone: 'chgFg' };
  if (tag === '확인 필요') return { text: '확인 필요', tone: 'chkFg' };
  if (tag === '선택') return { text: '알림 없음(브리핑에만)', tone: 'fg3' };
  return undefined;
}

/**
 * 확정 일정 화면 행 1개의 표시 글·강조·소리 글을 계산한다(D-521).
 * 시간 기준은 서울 날짜이며 now 인자만 사용한다.
 */
export function scheduleRow(entry: ScheduleEntry, ctx: ScheduleRowContext, now: Date): ScheduleRow {
  const reminderEntry = isWeekReminder(entry);
  const kind = entryKind(entry);
  const kw = kindWord(kind);
  const key = `${reminderEntry ? 'reminder' : 'deadline'}:${entry.id}`;

  const rawTitle = entry.title.trim();
  const summaryTitle = !reminderEntry ? entry.summaryTitle?.trim() || '' : '';
  const title = summaryTitle || entry.title;
  const hasDistinctOrig = Boolean(summaryTitle && summaryTitle !== rawTitle);

  const flag = reminderEntry ? undefined : tagFlag(entry.tag);
  let subParts: ScheduleRowSubParts;
  if (reminderEntry) {
    subParts = {
      kindWord: kw,
      tail: REMINDER_TAIL[entry.trigger],
      tailTone: 'fg3',
    };
  } else {
    const course = entry.course?.trim() || undefined;
    let baseTail: string | undefined;
    if (entry.itemKind === 'video') {
      baseTail =
        entry.minutes && entry.minutes > 0
          ? `영상 ${entry.minutes}분 · 출결 반영`
          : '영상 · 출결 반영';
    } else if (kind === 'event' && entry.summaryWhere?.trim()) {
      baseTail = entry.summaryWhere.trim();
    } else if (hasDistinctOrig) {
      baseTail = rawTitle;
    }

    const tail = [baseTail, flag?.text].filter(Boolean).join(' · ') || undefined;
    subParts = {
      kindWord: kw,
      ...(course ? { course } : {}),
      ...(tail ? { tail, tailTone: flag?.tone ?? 'fg3' } : {}),
    };
  }

  const done = !reminderEntry && entry.submitted === true;
  const isUndated = !reminderEntry && (entry.undated === true || !entry.ymd);
  const timeUnknown = !reminderEntry && entry.timeUnknown === true;
  const entryPast = isEntryPast(entry, now);
  const diff = isUndated ? null : dDay(entry.ymd, now);
  const act = actionWord(kind);
  const passedLabel = kind === 'reminder' ? '알림 지남' : '지났어요';
  const isDeadlineKind = kind === 'assignment' || kind === 'discussion';

  let right: ScheduleRowRight;
  let past = false;

  if (done) {
    const l1 = isUndated
      ? '날짜 없음'
      : diff === 0
        ? timeUnknown
          ? '오늘'
          : entry.time
        : diff === 1 && ctx !== 'ended'
          ? '내일'
          : formatShortDate(entry.ymd);
    right = { l1, l2: '냈어요', tone: 'done' };
    past = false;
  } else if (ctx === 'undated' || isUndated) {
    right = { l1: '날짜 없음', tone: 'muted' };
    past = false;
  } else if (ctx === 'overdue' || (ctx === 'day' && diff !== null && diff < 0 && isDeadlineKind)) {
    right = { l1: formatShortDate(entry.ymd), tag: '마감 지남', tone: 'overdue' };
    past = false;
  } else if (ctx === 'ended' || (ctx === 'day' && diff !== null && diff < 0)) {
    right = { l1: formatShortDate(entry.ymd), l2: passedLabel, tone: 'muted' };
    past = true;
  } else if (ctx === 'today' || (ctx === 'day' && diff === 0)) {
    const l1 = timeUnknown ? '오늘' : entry.time;
    if (entryPast) {
      right = { l1, l2: passedLabel, tone: 'muted' };
      past = true;
    } else {
      right = { l1, l2: act, tone: isDeadlineKind ? 'urgent' : 'normal' };
      past = false;
    }
  } else {
    const l1 = diff === 1 ? '내일' : formatShortDate(entry.ymd);
    const l2 = timeUnknown ? act : `${entry.time} ${act}`;
    const urgent = isDeadlineKind && diff === 1 && !entryPast;
    right = { l1, l2, tone: urgent ? 'urgent' : 'normal' };
    past = false;
  }

  const a11yParts: string[] = [kw, title];
  if (hasDistinctOrig) {
    a11yParts.push(`원래 제목 ${rawTitle}`);
  }
  if (isUndated) {
    a11yParts.push('날짜 없음');
  } else {
    const dateText = formatFullDate(entry.ymd);
    const timeText = timeUnknown ? '' : formatKoreanTime(entry.time);
    a11yParts.push([dateText, timeText, act].filter(Boolean).join(' '));
  }
  if (done) {
    a11yParts.push('냈어요');
  } else if (right.tone === 'overdue') {
    a11yParts.push('마감 지남');
  } else if (past) {
    a11yParts.push(passedLabel);
  }
  if (flag) {
    a11yParts.push(flag.text);
  }

  return {
    key,
    id: entry.id,
    kind,
    title,
    subParts,
    right,
    past,
    done,
    a11yLabel: a11yParts.join(', '),
  };
}
