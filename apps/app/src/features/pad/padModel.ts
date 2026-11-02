// 패드 보드(S-14) 순수 로직.
import type { DeadlineItem, WeekView } from '../../data';

export const PAD_MIN_WIDTH = 900;

export const isPad = (width: number): boolean => width >= PAD_MIN_WIDTH;

export const PAD_CLASS_ANSWER =
  '지금 회로이론 수업을 듣고 있어요. 지금까지 공지 1건을 들었고, 수업 끝나면 확인 카드로 보여드릴게요.';

/** 패드 대화의 고정 답변. 해당 없으면 null이라 기본 답변을 쓴다. */
export function padFixedAnswer(text: string): string | null {
  return /(녹음|수업)/.test(text) ? PAD_CLASS_ANSWER : null;
}

const addDays = (ymd: string, n: number): string => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export type DayColumn = { ymd: string; items: DeadlineItem[] };

/** 월~금 5열. 변경·확인 필요 항목은 아래 별도 영역이라 제외한다. */
export function weekColumns(week: WeekView): DayColumn[] {
  return Array.from({ length: 5 }, (_, i) => {
    const ymd = addDays(week.start, i);
    return { ymd, items: week.deadlines.filter((d) => d.ymd === ymd) };
  });
}

export type DayState = 'past' | 'today' | 'future';

export function dayState(offsetFromToday: number): DayState {
  return offsetFromToday < 0 ? 'past' : offsetFromToday === 0 ? 'today' : 'future';
}

/** 선택 카드를 다시 누르면 선택 해제. */
export function toggleSelect(current: string | null, id: string): string | null {
  return current === id ? null : id;
}

export function headline(week: WeekView): string {
  const due = week.deadlines.length;
  return `이번 주 마감 ${due}건 · 바뀐 것 ${week.changes.length} · 확인 필요 ${week.needsCheck.length}`;
}

const WEEKDAYS = '일월화수목금토';
const kst = (d: Date) => new Date(d.getTime() + 9 * 3600_000);

/** "3월 4일 수요일" */
export function dayTitle(now: Date): string {
  const k = kst(now);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${WEEKDAYS[k.getUTCDay()]}요일`;
}

/** "11:12 3월 4일 (수)" */
export function clockLabel(now: Date): string {
  const k = kst(now);
  return `${k.toISOString().slice(11, 16)} ${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 (${WEEKDAYS[k.getUTCDay()]})`;
}

/** 월요일 시작 주의 "3월 2일 – 6일" */
export function weekRange(start: string): string {
  const [, m, d] = start.split('-').map(Number);
  const [, em, ed] = addDays(start, 4).split('-').map(Number);
  return `${m}월 ${d}일 – ${em === m ? '' : `${em}월 `}${ed}일`;
}
