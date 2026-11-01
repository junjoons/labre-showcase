import type { DeadlineItem, ReportReason } from '../../data';
import { dDay } from '../../../../../packages/shared/src/date/seoul';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** "3월 5일 (목) 23:59 · 내일" */
export function whenLabel(item: DeadlineItem, now: Date): string {
  const d = new Date(`${item.ymd}T00:00:00Z`);
  const base = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEK[d.getUTCDay()]}) ${item.time}`;
  const days = dDay(item.ymd, now);
  return days === 1 ? `${base} · 내일` : days === 0 ? `${base} · 오늘` : base;
}

/** 원문을 [앞, 강조, 뒤]로 나눈다. 강조가 없거나 원문에 없으면 통째로 앞. */
export function splitMark(quote: string, mark?: string): [string, string, string] {
  const i = mark ? quote.indexOf(mark) : -1;
  if (!mark || i < 0) return [quote, '', ''];
  return [quote.slice(0, i), mark, quote.slice(i + mark.length)];
}

export function reasonOptions(check: boolean): { reason: ReportReason; label: string }[] {
  return [
    { reason: 'not-target', label: check ? '대상이 아니에요' : '수강하지 않아요' },
    { reason: 'done', label: '이미 했어요' },
    { reason: 'wrong-date', label: '날짜가 틀렸어요' },
    { reason: 'other', label: '기타' },
  ];
}

export const isCheck = (item: DeadlineItem) => item.tag === '확인 필요';

export function ctaLabel(item: DeadlineItem): string {
  return item.source === 'LMS' ? 'LMS에서 영상 보기' : '학과 공지에서 확인하기';
}

export function linkLabel(item: DeadlineItem): string {
  return item.source === 'LMS' ? 'LMS에서 원문 보기 ›' : '학과 공지 원문 보기 ›';
}
