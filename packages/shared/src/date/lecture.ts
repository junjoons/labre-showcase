// 수업 녹음의 말로 한 날짜를 실제 날짜로(D-217). 모델은 구조화 시간 표현(TemporalExpr)만 내고 계산은 이 순수 함수가 한다.
// 기준은 서버가 만든 AnchorContext(수업 시작 시각의 서울 날짜, 월요일 시작 주, 학기 범위, 시간표 회차)다.
// 주 시작·서울 경계는 seoul.ts weekStart·seoulYmd와 같고, 학기 끝은 range.ts '이번 학기'와 같은 경계다.
// 시스템 시간대를 쓰지 않는다: 날짜는 YYYY-MM-DD 글로 다루고 UTC 필드만 읽는다(TZ=UTC로 돌려도 같은 결과).
// 규칙 검산: 말한 요일과 계산 요일 일치, 과거 날짜 금지(오늘은 확인 필요), 학기 밖 경고, 시각은 말했을 때만,
// 토·일 수업의 '다음 주 월·화요일'은 후보 둘. 리서치 2-11 F.
import { seoulYmd, weekStart } from './seoul';

const DAY_MS = 86400_000;

export type Weekday = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
/** 월요일부터 */
export const WEEKDAYS: readonly Weekday[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
type WeekKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
const WEEK_KEYS: readonly WeekKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export type AcademicEvent = 'midterm' | 'final' | 'other';
export type EventRelation = 'week_before' | 'week_of' | 'day_before' | 'after';

/** 모델이 내는 구조화 시간 표현. time은 말했을 때만 'HH:MM'(24시간) */
export type TemporalExpr =
  /** "11월 20일"(weekday: 같이 말한 요일) */
  | {
      kind: 'absolute';
      month: number;
      day: number;
      year?: number;
      weekday?: Weekday;
      time?: string;
    }
  /** "다음 주 화요일"(1), "이번 주 금요일"(0), "담주"(1), "다다음 주"(2), "지난주"(-1) */
  | { kind: 'weekday_in_week'; week_offset: number; weekday: Weekday; time?: string }
  /** "금요일까지": 오늘 포함 다가오는 그 요일 */
  | { kind: 'next_weekday'; weekday: Weekday; time?: string }
  /** "내일" 1, "모레·내일모레" 2, "글피" 3 */
  | { kind: 'relative_days'; days: number; time?: string }
  /** "다음 시간" 1, "다다음 시간" 2 */
  | { kind: 'next_session'; offset: number; time?: string }
  /** "중간고사 전 주" */
  | { kind: 'event_relative'; event: AcademicEvent; relation: EventRelation; event_name?: string }
  /** "조만간", "나중에" */
  | { kind: 'unresolved'; reason?: string };

/** 시간표 칸: day 0=일요일~6=토요일, start·end는 서울 자정부터 분 */
export interface SessionSlot {
  day: number;
  start: number;
  end: number;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface CourseSession {
  n: number;
  date: string;
  weekday: Weekday;
  start: string;
  end: string;
}

/** 서버가 만들어 모델에게도 보여 주는 기준 정보(모델에게 달력 계산을 시키지 않는다) */
export interface AnchorContext {
  lecture_date: string;
  lecture_weekday: Weekday;
  week_starts_on: 'MON';
  timezone: 'Asia/Seoul';
  semester: DateRange & { midterm_week?: DateRange; final_week?: DateRange };
  this_week: Record<WeekKey, string>;
  next_week: Record<WeekKey, string>;
  /** 수업 다음 날부터 8주 회차(시간표가 있을 때만) */
  course_sessions: CourseSession[];
}

export interface AnchorOptions {
  sessions?: SessionSlot[];
  midterm?: DateRange;
  final?: DateRange;
}

/** 계산 결과. date는 하나로 정해졌을 때만, candidates는 학생이 고를 수 있는 날짜(결정 RPC가 이 안의 값만 받는다) */
export interface Resolution {
  date: string | null;
  time: string | null;
  candidates: string[];
  /** 검산 경고 코드 */
  checks: string[];
  needsConfirmation: boolean;
}

const addDays = (ymd: string, n: number): string =>
  new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
/** 월요일 0 ~ 일요일 6 */
const weekdayIndex = (ymd: string): number => (new Date(`${ymd}T00:00:00Z`).getUTCDay() + 6) % 7;
const weekdayOf = (ymd: string): Weekday => WEEKDAYS[weekdayIndex(ymd)]!;
const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

function validYmd(y: number, m: number, d: number): string | null {
  if (![y, m, d].every(Number.isInteger)) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    return null;
  return date.toISOString().slice(0, 10);
}

const monthEnd = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

/**
 * 학기 범위. 끝은 range.ts '이번 학기'와 같은 경계(1~2월 → 2월 말, 3~6월 → 6월 말, 7~8월 → 8월 말, 9~12월 → 12월 말),
 * 시작은 그 묶음의 첫날
 */
export function semesterRange(ymd: string): DateRange {
  const [y, m] = ymd.split('-').map(Number) as [number, number];
  const [from, to] = m <= 2 ? [1, 2] : m <= 6 ? [3, 6] : m <= 8 ? [7, 8] : [9, 12];
  return { start: `${y}-${pad(from)}-01`, end: monthEnd(y, to) };
}

const week = (monday: string): Record<WeekKey, string> =>
  Object.fromEntries(WEEK_KEYS.map((k, i) => [k, addDays(monday, i)])) as Record<WeekKey, string>;

const SESSION_WEEKS = 8;

export function buildAnchor(startedAt: Date, options: AnchorOptions = {}): AnchorContext {
  const lecture = seoulYmd(startedAt);
  const monday = weekStart(startedAt);
  const sessions: CourseSession[] = [];
  const slots = (options.sessions ?? []).filter(
    (s) =>
      Number.isInteger(s.day) &&
      s.day >= 0 &&
      s.day <= 6 &&
      s.end > s.start &&
      s.start >= 0 &&
      s.end <= 1440,
  );
  for (let i = 1; i <= SESSION_WEEKS * 7 && slots.length > 0; i++) {
    const ymd = addDays(lecture, i);
    const sunday0 = new Date(`${ymd}T00:00:00Z`).getUTCDay();
    const slot = slots.filter((s) => s.day === sunday0).sort((a, b) => a.start - b.start)[0];
    if (slot)
      sessions.push({
        n: sessions.length + 1,
        date: ymd,
        weekday: weekdayOf(ymd),
        start: hhmm(slot.start),
        end: hhmm(slot.end),
      });
  }
  return {
    lecture_date: lecture,
    lecture_weekday: weekdayOf(lecture),
    week_starts_on: 'MON',
    timezone: 'Asia/Seoul',
    semester: {
      ...semesterRange(lecture),
      ...(options.midterm ? { midterm_week: options.midterm } : {}),
      ...(options.final ? { final_week: options.final } : {}),
    },
    this_week: week(monday),
    next_week: week(addDays(monday, 7)),
    course_sessions: sessions,
  };
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const isWeekday = (v: unknown): v is Weekday =>
  typeof v === 'string' && (WEEKDAYS as string[]).includes(v);

interface Raw {
  date: string | null;
  candidates?: string[];
  checks: string[];
  /** 함께 말한 요일(계산 요일과 비교) */
  spoken?: Weekday;
}

function compute(expr: TemporalExpr, a: AnchorContext): Raw {
  const lecture = a.lecture_date;
  switch (expr.kind) {
    case 'absolute': {
      const y0 = Number(lecture.slice(0, 4));
      const spoken = isWeekday(expr.weekday) ? expr.weekday : undefined;
      let ymd: string | null;
      if (expr.year !== undefined) ymd = validYmd(expr.year, expr.month, expr.day);
      else {
        // 연도는 학기 범위로: 올해 날짜가 학기 시작 전이면 다음 해(12월 수업의 '1월 5일')
        const same = validYmd(y0, expr.month, expr.day);
        ymd = same && same >= a.semester.start ? same : validYmd(y0 + 1, expr.month, expr.day);
      }
      return ymd
        ? { date: ymd, checks: [], ...(spoken ? { spoken } : {}) }
        : { date: null, checks: ['invalid_date'] };
    }
    case 'weekday_in_week': {
      if (
        !isWeekday(expr.weekday) ||
        !Number.isInteger(expr.week_offset) ||
        expr.week_offset < -1 ||
        expr.week_offset > 2
      )
        return { date: null, checks: ['out_of_range'] };
      const idx = WEEKDAYS.indexOf(expr.weekday);
      const monday = a.this_week.mon;
      const ymd = addDays(monday, expr.week_offset * 7 + idx);
      // 토·일 수업의 '다음 주 월·화요일': 월요일 시작이면 이번 주말 바로 뒤, 일요일 시작 관습이면 한 주 뒤. 둘 다 내고 묻는다
      if (
        expr.week_offset === 1 &&
        (a.lecture_weekday === 'SAT' || a.lecture_weekday === 'SUN') &&
        (expr.weekday === 'MON' || expr.weekday === 'TUE')
      ) {
        return { date: null, candidates: [ymd, addDays(ymd, 7)], checks: ['week_boundary'] };
      }
      return { date: ymd, checks: [], spoken: expr.weekday };
    }
    case 'next_weekday': {
      if (!isWeekday(expr.weekday)) return { date: null, checks: ['out_of_range'] };
      const diff = (WEEKDAYS.indexOf(expr.weekday) - weekdayIndex(lecture) + 7) % 7;
      return { date: addDays(lecture, diff), checks: [], spoken: expr.weekday };
    }
    case 'relative_days': {
      if (!Number.isInteger(expr.days) || expr.days < 0 || expr.days > 120)
        return { date: null, checks: ['out_of_range'] };
      return { date: addDays(lecture, expr.days), checks: [] };
    }
    case 'next_session': {
      if (a.course_sessions.length === 0) return { date: null, checks: ['no_schedule'] };
      const session =
        Number.isInteger(expr.offset) && expr.offset >= 1
          ? a.course_sessions[expr.offset - 1]
          : undefined;
      return session
        ? { date: session.date, checks: [] }
        : { date: null, checks: ['out_of_range'] };
    }
    case 'event_relative': {
      const range =
        expr.event === 'midterm'
          ? a.semester.midterm_week
          : expr.event === 'final'
            ? a.semester.final_week
            : undefined;
      if (!range) return { date: null, checks: ['no_academic_calendar'] };
      const ymd =
        expr.relation === 'week_before'
          ? addDays(range.start, -7)
          : expr.relation === 'day_before'
            ? addDays(range.start, -1)
            : expr.relation === 'after'
              ? addDays(range.end, 1)
              : range.start;
      return { date: ymd, checks: [] };
    }
    default:
      return { date: null, checks: ['unresolved'] };
  }
}

/** 시각이 없어도 확인 필요는 아니다(시각 미정 표시는 등록 단계가 한다) */
const INFO_ONLY = new Set(['time_unknown']);

export function resolveTemporal(expr: TemporalExpr, anchor: AnchorContext): Resolution {
  const raw = compute(expr, anchor);
  const checks = [...raw.checks];
  let date = raw.date;
  let candidates = raw.candidates ?? [];
  if (date) {
    if (raw.spoken && weekdayOf(date) !== raw.spoken) checks.push('weekday_mismatch');
    if (date < anchor.lecture_date) {
      // 과거 날짜는 고를 수 없다
      checks.push('past_date');
      date = null;
    } else {
      if (date === anchor.lecture_date) checks.push('today');
      if (date < anchor.semester.start || date > anchor.semester.end)
        checks.push('outside_semester');
    }
    candidates = date ? [date] : [];
  }
  const said =
    'time' in expr && typeof expr.time === 'string' && TIME.test(expr.time) ? expr.time : null;
  if (!said && expr.kind !== 'unresolved' && expr.kind !== 'event_relative')
    checks.push('time_unknown');
  return {
    date,
    time: said,
    candidates,
    checks,
    needsConfirmation: checks.some((c) => !INFO_ONLY.has(c)),
  };
}
