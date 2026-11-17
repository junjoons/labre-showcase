import type { DeadlineItem, ReportReason } from '../../data';
import { dDay } from '../../../../../packages/shared/src/date/seoul';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** "3월 5일 (목) 23:59 · 내일" */
export function whenLabel(item: DeadlineItem, now: Date, tail = true): string {
  const d = new Date(`${item.ymd}T00:00:00Z`);
  const day = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEK[d.getUTCDay()]})`;
  // 시각 미정(구두 공지에 시각이 없었음)이면 날짜만
  const base = item.timeUnknown ? day : `${day} ${item.time}`;
  if (!tail) return base; // D-day 칩이 옆에 있으면 꼬리표는 같은 정보 두 번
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
  if (item.source !== 'LMS') return '학과 공지에서 확인하기';
  return item.itemKind === 'video' ? 'LMS에서 영상 보기' : 'LMS에서 열기';
}

export function linkLabel(item: DeadlineItem): string {
  return item.source === 'LMS' ? 'LMS에서 원문 보기 ›' : '학과 공지 원문 보기 ›';
}

const ATTENDANCE_REASONS = ['출결 반영', '출결 대상 아님'];

/** '왜 나한테 왔나요' 값. 출결 표시는 사유가 아니라서 LMS는 과목명 템플릿으로 만들고, 없으면 null(행 숨김). */
export function whyLabel(item: DeadlineItem): string | null {
  const why = item.why.trim();
  if (why && !ATTENDANCE_REASONS.includes(why)) return why;
  return item.source === 'LMS' && item.course
    ? `${item.course} 수강 중 · HY-ON 수강 목록 기준`
    : null;
}

/** 날짜 큰 줄 아래 보조 줄: 출처 · 영상 길이(데이터에 있는 것만). */
export function detailSub(item: DeadlineItem): string {
  const minutes = item.itemKind === 'video' && item.minutes ? `영상 ${item.minutes}분` : '';
  return [item.source === 'LMS' ? 'LMS' : '학과', minutes].filter(Boolean).join(' · ');
}
