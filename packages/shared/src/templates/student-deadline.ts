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
