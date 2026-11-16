// 동기화된 LMS 출결(lms_attendance)로 출결 질문에 답하는 글(D-41).
// 날짜·과목명·출결 값은 DB 필드에서 넣는다. 모델 글에 맡기지 않는다(규칙 6). 마감 표는 쓰지 않는다(deadlines_list 몫).
import { formatDay, seoulYmd } from '../date/seoul';
import type { AttendanceState } from '../schema/enums';
import { escapeMarkdown } from './answers';
import { chipLine } from './chips';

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

/** 요약 줄(D-196): "출석 N · 지각 N · 결석 N (학습요소 N개)". 공결·미결·확인 필요는 있을 때만 결석 뒤에 붙는다 */
function summaryLine(s: AttendanceSummary): string {
  const parts = (['present', 'late', 'absent'] as const).map((k) => `${LABEL[k]} ${s[k]}`);
  for (const k of ['excused', 'pending', 'unknown'] as const)
    if (s[k] > 0) parts.push(`${LABEL[k]} ${s[k]}`);
  return `${parts.join(' · ')} (학습요소 ${s.total}개)`;
}

/** 제목의 날짜 표기("03/05(목)", "3/5") */
const TITLE_DATE = /\d{1,2}\/\d{1,2}\s*(?:\([월화수목금토일]\))?/g;
/** 사람 이름: "Last, First"(영문 쉼표 꼴). 앞뒤에 "/"로 붙은 한글 이름까지 뗀다 */
const NAME_PAIR = /[A-Za-z][A-Za-z.'-]*,\s*[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)*/;
const TITLE_NAME = new RegExp(
  `(?:[가-힣]{2,4}\\s*/\\s*)?${NAME_PAIR.source}(?:\\s*/\\s*[가-힣]{2,4})?`,
  'g',
);
const TITLE_PROF = /[가-힣]{2,4}\s*교수(?:님)?/g;
/** 과목·학기 꼬리: "(과목A)_2026" */
const TITLE_TAIL = /\s*\([^()]*\)\s*_?\s*(?:\d{4}(?:-\d)?)?\s*$/;
/** 짧은 표시로 쓸 만한 회차 낱말 */
const TITLE_UNIT = /Ch\.?\s?\d+|\d+\s*주차(?:\s*\d+\s*차시)?|\d+\s*차시|Lecture\s?\d+/i;
const MAX_SHORT = 16;

/** 수업 출석부(smart_attendance)는 제목이 날짜와 교수 이름이다. DB에 종류 칸이 없어 제목 모양으로 가른다 */
function isClassTitle(title: string): boolean {
  return /^\s*\d{1,2}\/\d{1,2}\s*\(/.test(title) || NAME_PAIR.test(title);
}

/**
 * 영상 항목 제목의 짧은 표시(D-52). 되풀이된 날짜, 사람 이름, 과목·학기 꼬리를 떼고 "Ch21"처럼 회차만 남긴다.
 * 회차를 못 찾으면 다듬은 제목을 줄여 쓰고, 다 떼서 비면 빈 글이다
 */
export function shortAttendanceTitle(title: string): string {
  const cleaned = title
    .replace(TITLE_PROF, ' ')
    .replace(TITLE_NAME, ' ')
    .replace(/(^|\s)\/(?=\s|$)/g, ' ')
    .replace(TITLE_DATE, ' ')
    .replace(TITLE_TAIL, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const unit = TITLE_UNIT.exec(cleaned)?.[0];
  if (unit) return unit.replace(/\s+/g, ' ');
  return cleaned.length > MAX_SHORT ? `${cleaned.slice(0, MAX_SHORT - 1)}…` : cleaned;
}

/**
 * 출결 항목 한 줄(D-52): "<M/D(요일)> <수업|영상> <결석|지각|공결>", 영상이면 짧은 표시를 붙인다.
 * 날짜·종류·상태는 DB 필드에서 넣고, 출석부 제목은 쓰지 않아 사람 이름이 보일 수 없다(규칙 6). 짧은 표시는 escapeMarkdown(D-196)
 */
export function attendanceItemLine(item: AttendanceItem, now: Date): string {
  const klass = isClassTitle(item.title);
  const day = item.due_at ? `${formatDay(seoulYmd(new Date(item.due_at)), now, 'short')} ` : '';
  const short = klass ? '' : shortAttendanceTitle(item.title);
  return `${day}${klass ? '수업' : '영상'} ${LABEL[item.status]}${short ? ` ${escapeMarkdown(short)}` : ''}`;
}

/** 목록에 보이는 결석·지각 항목 수. 나머지는 "외 N건"이다 */
const MAX_LINES = 5;

/** 결석·지각 항목 줄. 최근 날짜 순(날짜 없는 항목은 뒤), 5건까지 */
function problemLines(items: AttendanceItem[], now: Date): string[] {
  const rows = items
    .filter((r) => r.status === 'absent' || r.status === 'late')
    .sort((a, b) =>
      a.due_at === null || b.due_at === null
        ? Number(a.due_at === null) - Number(b.due_at === null)
        : b.due_at.localeCompare(a.due_at),
    );
  const lines = rows.slice(0, MAX_LINES).map((r) => `- ${attendanceItemLine(r, now)}`);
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
  const label = course === null ? '전체 과목' : escapeMarkdown(courseLabel(course));
  const minutes = Math.max(0, Math.floor((now.getTime() - syncedAt.getTime()) / 60_000));
  const head = fresh
    ? [`${label} 출결 · 방금 LMS에서 확인 (${at})`]
    : [`${label} 출결 · ${minutes}분 전에 확인한 기록 (${at})`, STALE_NOTE];
  // 과목마다 과목 칩 + 요약 줄 + 결석·지각 글머리(D-196). 칩 앞은 빈 줄
  const courseBlock = (
    name: string,
    s: AttendanceSummary,
    rows: AttendanceItem[],
    none: boolean,
  ) => [
    '',
    chipLine('course', { label: courseLabel(name) }),
    summaryLine(s),
    ...(() => {
      const lines = problemLines(rows, now);
      return lines.length > 0 || !none ? lines : ['결석·지각 없음'];
    })(),
  ];
  if (course !== null) {
    const [summary] = summarizeAttendance(items);
    if (!summary) return [...head, 'LMS에 이 과목의 출결 항목이 없어요.'].join('\n');
    return [...head, ...courseBlock(course, summary, items, true)].join('\n');
  }
  return [
    ...head,
    ...summarizeAttendance(items).flatMap((s) =>
      courseBlock(
        s.course,
        s,
        items.filter((r) => r.course === s.course),
        false,
      ),
    ),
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
