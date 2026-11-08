// 동기화된 LMS 출결(lms_attendance)로 출결 질문에 답하는 글(D-41).
// 날짜·과목명·출결 값은 DB 필드에서 넣는다. 모델 글에 맡기지 않는다(규칙 6). 마감 표는 쓰지 않는다(deadlines_list 몫).
import { formatDay, seoulYmd } from '../date/seoul';
import type { AttendanceState } from '../schema/enums';

/** LMS 과목명 앞의 학기·학수번호 접두(예: 202600XX00000_). 보이는 글에서만 뗀다 */
const COURSE_CODE = /^[0-9A-Z]{6,}_/;

/**
 * 학생에게 보이는 과목명(D-45). 코드 접두를 뗀다. 저장된 원래 이름과 맞춤 키는 바꾸지 않는다.
 * 떼고 나서 비면 원래 이름을 쓴다
 */
export function courseLabel(name: string): string {
  const trimmed = name.trim();
  return trimmed.replace(COURSE_CODE, '').trim() || trimmed;
}

/** lms_attendance에서 읽는 칸. 출결 반영 항목(use_attendance=true)마다 한 행이다 */
export interface AttendanceItem {
  course: string;
  title: string;
  due_at: string | null;
  status: AttendanceState;
}

export interface AttendanceSummary extends Record<AttendanceState, number> {
  course: string;
  /** 총 학습요소 수(출결 반영 항목 수). 상태별 수의 합과 같다 */
  total: number;
}

const LABEL: Record<AttendanceState, string> = {
  present: '출석',
  excused: '공결',
  late: '지각',
  absent: '결석',
  pending: '미결',
  unknown: '확인 필요',
};
/** 요약 줄에 늘 쓰는 순서. unknown은 있을 때만 붙인다 */
const SHOWN: AttendanceState[] = ['present', 'excused', 'late', 'absent', 'pending'];
const MAX_LINES = 8;
const OFFSET_MS = 9 * 3600_000;

function hm(d: Date): string {
  const s = new Date(d.getTime() + OFFSET_MS);
  return `${String(s.getUTCHours()).padStart(2, '0')}:${String(s.getUTCMinutes()).padStart(2, '0')}`;
}

/** 과목별 상태 수. 과목명 순서 */
export function summarizeAttendance(items: AttendanceItem[]): AttendanceSummary[] {
  const by = new Map<string, AttendanceSummary>();
  for (const it of items) {
    const s = by.get(it.course) ?? {
      course: it.course,
      total: 0,
      present: 0,
      late: 0,
      absent: 0,
      excused: 0,
      pending: 0,
      unknown: 0,
    };
    s.total += 1;
    s[it.status] += 1;
    by.set(it.course, s);
  }
  return [...by.values()].sort((a, b) => a.course.localeCompare(b.course));
}

function summaryLine(s: AttendanceSummary): string {
  const parts = SHOWN.map((k) => `${LABEL[k]} ${s[k]}`);
  if (s.unknown > 0) parts.push(`${LABEL.unknown} ${s.unknown}`);
  return `총 학습요소 ${s.total}개 중 ${parts.join(', ')}`;
}

/** 결석·지각 항목 줄. 날짜 순, 날짜 없는 항목은 뒤 */
function problemLines(items: AttendanceItem[], now: Date): string[] {
  const rows = items
    .filter((r) => r.status === 'absent' || r.status === 'late')
    .sort((a, b) => (a.due_at ?? '￿').localeCompare(b.due_at ?? '￿'));
  const lines = rows.slice(0, MAX_LINES).map((r) => {
    const day = r.due_at ? `${formatDay(seoulYmd(new Date(r.due_at)), now, 'short')} ` : '';
    return `- ${LABEL[r.status]} ${day}${r.title}`;
  });
  if (rows.length > MAX_LINES) lines.push(`외 ${rows.length - MAX_LINES}건`);
  return lines;
}

export function attendanceText(input: {
  /** DB 과목명. null이면 전체 과목. 보일 때는 코드 접두를 뗀다 */
  course: string | null;
  items: AttendanceItem[];
  /** fresh면 이번에 LMS에서 읽은 시각, 아니면 마지막 동기화 시각(DB synced_at) */
  syncedAt: Date;
  now: Date;
  /** 이번 질문에 LMS를 새로 읽었는지(D-45). 아니면 "N분 전 동기화 기준"을 분명히 적는다 */
  fresh?: boolean;
}): string {
  const { course, items, syncedAt, now, fresh = false } = input;
  const at = `${formatDay(seoulYmd(syncedAt), now, 'short')} ${hm(syncedAt)}`;
  const label = course === null ? '전체 과목' : courseLabel(course);
  const minutes = Math.max(0, Math.floor((now.getTime() - syncedAt.getTime()) / 60_000));
  const head = fresh
    ? [`${label} 출결 · 방금 LMS에서 확인 (${at})`]
    : [`${label} 출결 · ${minutes}분 전에 확인한 기록 (${at})`, STALE_NOTE];
  if (course !== null) {
    const [summary] = summarizeAttendance(items);
    if (!summary) return [...head, 'LMS에 이 과목의 출결 항목이 없어요.'].join('\n');
    const lines = problemLines(items, now);
    return [...head, summaryLine(summary), ...(lines.length > 0 ? lines : ['결석·지각 없음'])].join(
      '\n',
    );
  }
  return [
    ...head,
    ...summarizeAttendance(items).flatMap((s) => [
      `${courseLabel(s.course)}: ${summaryLine(s)}`,
      ...problemLines(
        items.filter((r) => r.course === s.course),
        now,
      ),
    ]),
  ].join('\n');
}

/** 새 조회가 실패해 동기화 데이터로 답할 때 붙이는 줄 */
export const STALE_NOTE = '지금은 LMS를 새로 보지 못해서 마지막으로 확인한 기록으로 알려 드려요.';

/** 묻는 과목이 여럿과 맞을 때 되묻는 글 */
export function attendanceAskText(courses: string[]): string {
  return `어느 과목 출결을 볼까요? ${courses.map(courseLabel).join(', ')}`;
}

/** 묻는 과목이 동기화된 어떤 과목과도 맞지 않을 때 과목 목록을 보여 주며 고르게 하는 글. 과목명은 DB 값에서 코드 접두만 뗀다 */
export function attendanceCourseListText(courses: string[]): string {
  const names = [...new Set(courses.map(courseLabel))].sort((a, b) => a.localeCompare(b));
  return [
    '말씀하신 과목을 찾지 못했어요. 어느 과목 출결을 볼까요?',
    ...names.map((n) => `- ${n}`),
  ].join('\n');
}
