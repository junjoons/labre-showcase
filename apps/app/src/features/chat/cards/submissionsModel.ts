import { dDay, formatDay, seoulYmd } from '../../../../../../packages/shared/src/date/seoul';
import type { SubmissionItem } from '../../../../../../packages/shared/src/schema/submissions-card';
import type { StatusTagTone } from '../../../components/display';

export type SubmissionStatus = 'submitted' | 'overdue' | 'pending';

export interface SubmissionRowView {
  itemId: string;
  title: string;
  course: string | null;
  status: SubmissionStatus;
  /** 제출 시각·마감 안내 문구. due_at이 null인 미제출이나 submitted_at이 null인 제출 완료는 null */
  detail: string | null;
  /** 제목 아래 14 회색 줄('과목 · detail', 둘 중 하나만 있으면 그것만, 둘 다 없으면 null) */
  sub: string | null;
  /** 오른쪽 상태 딱지 */
  badge: { label: string; tone: StatusTagTone };
}

export interface SubmissionsView {
  rows: SubmissionRowView[];
  total: number;
  submittedCount: number;
  /** 'N건 중 M건 제출' */
  summary: string;
}

export const SUBMISSIONS_CARD_HEADER = '제출 확인';

const SEOUL_OFFSET_MS = 9 * 3600_000;
const pad2 = (n: number) => String(n).padStart(2, '0');

function seoulTime(d: Date): string {
  const s = new Date(d.getTime() + SEOUL_OFFSET_MS);
  return `${pad2(s.getUTCHours())}:${pad2(s.getUTCMinutes())}`;
}

function joinSub(course: string | null, detail: string | null): string | null {
  if (course && detail) return `${course} · ${detail}`;
  return course ?? detail;
}

function rowView(item: SubmissionItem, now: Date): SubmissionRowView {
  const course = item.course?.trim() || null;

  if (item.submitted) {
    let detail: string | null = null;
    if (item.submitted_at) {
      const sub = new Date(item.submitted_at);
      detail = `${formatDay(seoulYmd(sub), now, 'short')} ${seoulTime(sub)} 제출`;
    }
    return {
      itemId: item.item_id,
      title: item.title,
      course,
      status: 'submitted',
      detail,
      sub: joinSub(course, detail),
      badge: { label: '제출 완료', tone: 'accent' },
    };
  }

  if (item.due_at === null) {
    return {
      itemId: item.item_id,
      title: item.title,
      course,
      status: 'pending',
      detail: null,
      sub: course,
      badge: { label: '미제출', tone: 'check' },
    };
  }

  const due = new Date(item.due_at);
  const ymd = seoulYmd(due);

  if (due.getTime() < now.getTime()) {
    const detail = `${formatDay(ymd, now, 'short')} 마감 지남`;
    return {
      itemId: item.item_id,
      title: item.title,
      course,
      status: 'overdue',
      detail,
      sub: joinSub(course, detail),
      badge: { label: '미제출', tone: 'dday' },
    };
  }

  const time = seoulTime(due);
  const detail =
    dDay(ymd, now) === 0 ? `오늘 ${time}까지` : `${formatDay(ymd, now, 'short')} ${time}까지`;
  return {
    itemId: item.item_id,
    title: item.title,
    course,
    status: 'pending',
    detail,
    sub: joinSub(course, detail),
    badge: { label: '미제출', tone: 'check' },
  };
}

/**
 * 제출 확인 카드 표시 값(D-497).
 * 모든 날짜·시각은 서울 기준(shared date/seoul), 모든 글은 카드 값에서만 만든다(규칙 6).
 */
export function submissionsView(
  items: readonly SubmissionItem[],
  now: Date = new Date(),
): SubmissionsView {
  const rows = items.map((item) => rowView(item, now));
  const total = rows.length;
  const submittedCount = rows.filter((r) => r.status === 'submitted').length;
  return {
    rows,
    total,
    submittedCount,
    summary: `${total}건 중 ${submittedCount}건 제출`,
  };
}
