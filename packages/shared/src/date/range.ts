// 학생이 마감을 물을 때 말한 기간(오늘·내일·이번 주·다음 주·특정 날짜)을 서울 기준 날짜 범위로 바꾼다(D-54).
// 모델은 날짜를 쓰지 않고 코드가 최신 학생 글에서 읽는다. 기본은 이번 주(오늘부터 일요일까지)다.
import { resolveDay } from './relative';
import { dDay, seoulYmd, weekStart } from './seoul';

const DAY_MS = 86400_000;

export interface Period {
  /** 템플릿에 쓰는 말(오늘, 이번 주, 11월 23일, 다음 주 화요일) */
  label: string;
  /** 서울 기준 YYYY-MM-DD, 양 끝 포함 */
  from: string;
  to: string;
}

const addDays = (ymd: string, n: number) =>
  new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** 실제 있는 날짜면 YYYY-MM-DD, 아니면 null */
function validYmd(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    return null;
  return date.toISOString().slice(0, 10);
}

const dayPeriod = (label: string, ymd: string): Period => ({ label, from: ymd, to: ymd });
const dateLabel = (ymd: string) => `${Number(ymd.slice(5, 7))}월 ${Number(ymd.slice(8, 10))}일`;

const MONTH_DAY = /(\d{1,2})\s*월\s*(\d{1,2})\s*일|(?<!\d)(\d{1,2})\s*[/.]\s*(\d{1,2})(?!\d)/;
const DAY_ONLY = /(?<![\d월])(\d{1,2})\s*일(?!요일)/;
const WEEKDAY = /(?:이번|다다음|다음|담)?\s*주?\s*[월화수목금토일]요일/;
const RELATIVE_DAY = /오늘|내일|모레|글피/;
const WEEK = /(다다음|다음|담)\s*주|이번\s*주/;
const MONTH = /이번\s*달/;
const SEMESTER = /이번\s*학기/;

/**
 * findPeriod가 알아듣는 기간 말(D-123). 모델이 넘긴 range를 못 알아들으면 결과에 이 목록을 사실로 준다. 요일·날짜는 예시 하나씩이다
 */
export const RANGE_WORDS = [
  '오늘',
  '내일',
  '모레',
  '내일까지',
  '이번 주',
  '다음 주',
  '다다음 주',
  '이번 달',
  '이번 학기',
  '금요일',
  '다음 주 화요일',
  '11월 23일',
] as const;

/** 그달 말일 YYYY-MM-DD */
const monthEnd = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

/** 학기 끝: 1~2월은 2월 말, 3~6월은 6월 말, 7~8월은 8월 말, 9~12월은 12월 말(memory until end_of_semester와 같은 경계) */
function semesterEnd(today: string): string {
  const [y, m] = today.split('-').map(Number) as [number, number];
  return monthEnd(y, m <= 2 ? 2 : m <= 6 ? 6 : m <= 8 ? 8 : 12);
}

/** 00:00~04:59(서울)에는 "오늘"·"내일"이 모호하다. 학생은 보통 다가오는 낮을 말한다(D-55) */
const EARLY_HOURS = 5;
const isEarly = (now: Date) => new Date(now.getTime() + 9 * 3600_000).getUTCHours() < EARLY_HOURS;

/**
 * 하루를 가리키는 말 뒤에 "까지"가 붙으면 오늘부터 그날까지다(D-55: "내일까지"는 오늘과 내일, "오늘까지"는 오늘).
 * 까지가 없으면 그날 하루다. 새벽(00~05시)의 "내일"은 달력상 오늘도 같이 넣는다
 */
function dayOrUntil(
  text: string,
  match: RegExpExecArray,
  label: string,
  ymd: string,
  now: Date,
): Period {
  const today = seoulYmd(now);
  const after = text.slice((match.index ?? 0) + match[0].length);
  if (/^\s*까지/.test(after) && ymd > today) return { label: `${label}까지`, from: today, to: ymd };
  if (label === '내일' && isEarly(now)) return { label: '오늘·내일', from: today, to: ymd };
  return dayPeriod(label, ymd);
}

/** 기간 말이 있으면 그 기간, 없으면 null(D-55: 이전에 물은 기간을 쓸지는 호출자가 정한다) */
export function findPeriod(text: string, now: Date): Period | null {
  const today = seoulYmd(now);
  const year = Number(today.slice(0, 4));

  const md = MONTH_DAY.exec(text);
  if (md) {
    const m = Number(md[1] ?? md[3]);
    const d = Number(md[2] ?? md[4]);
    let ymd = validYmd(year, m, d);
    // 반년 넘게 지난 날짜는 다음 해의 날짜로 본다(12월에 묻는 1/5)
    if (ymd && dDay(ymd, now) < -180) ymd = validYmd(year + 1, m, d);
    if (ymd) return dayOrUntil(text, md, dateLabel(ymd), ymd, now);
  } else {
    const only = DAY_ONLY.exec(text);
    if (only) {
      const d = Number(only[1]);
      const month = Number(today.slice(5, 7));
      // 이번 달에서 이미 지난 날이면 다음 달의 그날이다
      let ymd = validYmd(year, month, d);
      if (ymd && ymd < today) ymd = validYmd(month === 12 ? year + 1 : year, (month % 12) + 1, d);
      if (ymd) return dayOrUntil(text, only, dateLabel(ymd), ymd, now);
    }
  }

  const weekday = WEEKDAY.exec(text);
  const day = weekday && resolveDay(weekday[0], now);
  if (weekday && day) return dayOrUntil(text, weekday, day.label, day.ymd, now);

  const relative = RELATIVE_DAY.exec(text);
  const rel = relative && resolveDay(relative[0], now);
  if (relative && rel) return dayOrUntil(text, relative, rel.label, rel.ymd, now);

  const week = WEEK.exec(text);
  if (!week) {
    if (MONTH.test(text))
      return { label: '이번 달', from: today, to: monthEnd(year, Number(today.slice(5, 7))) };
    if (SEMESTER.test(text)) return { label: '이번 학기', from: today, to: semesterEnd(today) };
    return null;
  }
  const n = week[1] === '다다음' ? 2 : week[1] ? 1 : 0;
  const label = ['이번 주', '다음 주', '다다음 주'][n] as string;
  const monday = addDays(weekStart(now), n * 7);
  return { label, from: n === 0 ? today : monday, to: addDays(monday, 6) };
}

/** 기간 말이 없으면 이번 주(오늘부터 일요일까지)다 */
export function resolvePeriod(text: string, now: Date): Period {
  return findPeriod(text, now) ?? (findPeriod('이번 주', now) as Period);
}

/** 서울 날짜 글(YYYY-MM-DD)이 달력에 실제로 있는 날이면 그대로, 아니면 null(공백·요일 꼬리·다른 모양은 null) */
export function checkedYmd(text: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return m ? validYmd(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

/**
 * 모델이 날짜 둘(YYYY-MM-DD, 양 끝 포함)로 준 기간(D-532). 기간 말은 읽지 않는다(findPeriod 호출 0). 날짜는 줄이거나 자르지 않고 그대로
 * 쓰며, 카드·결과에 쓸 이름(label)만 코드가 시계로 계산한 오늘·내일·이번 주·다음 주와 같은 구간일 때 그 이름을 붙이고 아니면 날짜로 쓴다
 */
export function periodFromDates(from: string, to: string, now: Date): Period {
  const today = seoulYmd(now);
  if (from === to) {
    const label = from === today ? '오늘' : from === addDays(today, 1) ? '내일' : dateLabel(from);
    return dayPeriod(label, from);
  }
  const monday = weekStart(now);
  const spans: [string, string, string][] = [
    ['이번 주', monday, addDays(monday, 6)],
    ['이번 주', today, addDays(monday, 6)],
    ['다음 주', addDays(monday, 7), addDays(monday, 13)],
  ];
  const named = spans.find(([, a, b]) => a === from && b === to);
  return { label: named?.[0] ?? `${dateLabel(from)}~${dateLabel(to)}`, from, to };
}
