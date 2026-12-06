import { formatDay, seoulYmd } from '../../../../../../packages/shared/src/date/seoul';
import type { TagTone } from '../../../components/display';
import { TABS } from '../../nav/routes';
import { deadlineColumn } from './deadlineColumn';

export interface DeadlineSavedItem {
  title: string;
  course: string | null;
  dueAt: string;
  timeUnknown: boolean;
}

export interface DeadlineSavedView {
  title: string;
  /** 과목. 비었거나 null이면 null(카드에서 과목 줄을 그리지 않는다) */
  course: string | null;
  /** 서울 기준 'M/D(요일)' */
  date: string;
  /** 서울 기준 'HH:MM'. timeUnknown이면 null */
  time: string | null;
  /** 달력 아이콘 옆 날짜·시각 한 줄 */
  whenText: string;
  /** deadlineColumn 규칙을 따른 D-day 칩 */
  chip: { label: string; tone: TagTone };
}

export const DEADLINE_SAVED_HEADER = '일정에 넣었어요';
export const DEADLINE_SAVED_NOTE = '이번 주 탭에 표시돼요';
export const DEADLINE_SAVED_ACTION = '일정 보기';

/** [일정 보기]가 여는 이번 주 탭 경로(routes.ts의 기존 TABS 상수에서 꺼낸다) */
export const DEADLINE_SAVED_WEEK_HREF = TABS.find(
  (t): t is Extract<(typeof TABS)[number], { name: 'week' }> => t.name === 'week',
)!.href;

const SEOUL_OFFSET_MS = 9 * 3600_000;
const pad2 = (n: number) => String(n).padStart(2, '0');

function seoulTime(d: Date): string {
  const s = new Date(d.getTime() + SEOUL_OFFSET_MS);
  return `${pad2(s.getUTCHours())}:${pad2(s.getUTCMinutes())}`;
}

/**
 * 일정 등록 확인 카드 표시 값(D-496).
 * 날짜·시각·D-day는 모두 서울 기준(기기 시간대와 무관)이며, 제목·과목·날짜는 카드 값에서만 만든다(규칙 6).
 */
export function deadlineSavedView(
  item: DeadlineSavedItem,
  now: Date = new Date(),
): DeadlineSavedView {
  const due = new Date(item.dueAt);
  const ymd = seoulYmd(due);
  const date = formatDay(ymd, now, 'short');
  const col = deadlineColumn({ ymd, time: seoulTime(due), timeUnknown: item.timeUnknown }, now);
  const time = col.time || null;
  const course = item.course?.trim() || null;

  return {
    title: item.title,
    course,
    date,
    time,
    whenText: time ? `${date} ${time}` : date,
    chip: col.chip,
  };
}
