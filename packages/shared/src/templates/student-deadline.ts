// 학생이 글로 알려 준 마감을 저장한 뒤 대화에 올리는 확인 한 줄 템플릿(D-327).
// 날짜·과목·제목은 모두 DB에 저장된 행 값에서만 채운다(규칙 6).
import { formatDay, seoulYmd } from '../date/seoul';
import { shortWhen } from './routine';

export interface StudentDeadlineSavedInput {
  title: string;
  course?: string | null;
  dueAt: string;
  timeUnknown?: boolean;
}

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** 서울 시간 기준 한 줄 확인 문구. timeUnknown이면 시각을 빼고, 과목이 없으면 과목 칸을 뺀다 */
export function studentDeadlineSavedText({
  title,
  course,
  dueAt,
  timeUnknown = false,
}: StudentDeadlineSavedInput): string {
  const at = new Date(dueAt);
  const when = timeUnknown ? formatDay(seoulYmd(at), at, 'short') : shortWhen(at);
  const cleanCourse = course ? oneLine(course) : '';
  const cleanTitle = oneLine(title);
  const parts = [cleanCourse, cleanTitle, when].filter(Boolean);
  return `마감으로 적어 뒀어요: ${parts.join(' · ')}`;
}

/** 외부 글 가까이에서 쓴 마감의 카드 꼬리(D-515). 사유는 이 한 가지로만 표시한다(웹·강의 구분은 시연 뒤) */
export const STUDENT_DEADLINE_FOUND_TAIL = '공지에서 찾음';

export interface StudentDeadlineCardLineInput extends StudentDeadlineSavedInput {
  /** 외부 출처 행(user_items.reason '공지에서 찾음')이면 꼬리를 붙인다 */
  external?: boolean;
}

/**
 * 카드 첫 줄(D-515, 주인 링 안). 1인칭 확인 줄('적어 뒀어요')을 대신해 카드 행의 본문으로만 올라간다.
 * 날짜·시각·요일을 맨 앞에 두고(DB 저장값으로만 만든다), 제목은 따옴표 칸에 가둔다(안의 따옴표는 작은따옴표로). 출처 꼬리는 코드가 제목 칸 밖에 붙인다.
 */
export function studentDeadlineCardLine({
  title,
  course,
  dueAt,
  timeUnknown = false,
  external = false,
}: StudentDeadlineCardLineInput): string {
  const at = new Date(dueAt);
  const when = timeUnknown ? formatDay(seoulYmd(at), at, 'short') : shortWhen(at);
  const cleanCourse = course ? oneLine(course) : '';
  const quoted = `“${oneLine(title).replace(/["“”「」]/g, "'")}”`;
  const parts = [when, cleanCourse, quoted, ...(external ? [STUDENT_DEADLINE_FOUND_TAIL] : [])];
  return parts.filter(Boolean).join(' · ');
}
