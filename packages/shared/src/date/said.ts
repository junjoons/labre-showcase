// 병행 날짜 풀이기(D-463): 학생이 한 말 속 날짜·시각·기간·기준 차이·때 말을 한 함수가 읽어 값과 글 속 자리를 돌려준다.
// 기존 다섯 군데(relative·range·normalize·resolver·push-required)가 읽는 표현을 모두 포함하며,
// 모호한 말은 추측하지 않고 ambiguous에 후보를 그대로 담는다. 서울 시각 계산은 seoul.ts를 쓴다.
import { dDay, seoulYmd, weekStart } from './seoul';

export type SaidKind = 'date' | 'time' | 'datetime' | 'range' | 'offset' | 'part';
export type DayPart = '아침' | '점심' | '저녁' | '밤';

export interface SaidItem {
  readonly kind: SaidKind;
  /** 글에서 찾은 조각 그대로 (text.slice(start, end) === phrase) */
  readonly phrase: string;
  /** 글 속 시작 자리 (UTF-16 인덱스, 포함) */
  readonly start: number;
  /** 글 속 끝 자리 (UTF-16 인덱스, 미포함) */
  readonly end: number;
  /** 서울 날짜 YYYY-MM-DD */
  readonly ymd?: string;
  /** 시:분 HH:MM */
  readonly hm?: string;
  /** 기간 시작 YYYY-MM-DD (포함) */
  readonly from?: string;
  /** 기간 끝 YYYY-MM-DD (포함) */
  readonly to?: string;
  /** 기준 날짜에서의 일수 차이(전날=-1, 당일=0, 일주일 전=-7) */
  readonly offsetDays?: number;
  /** 때 말 */
  readonly part?: DayPart;
  /** 둘 이상으로 읽히는 후보(ymd, hm, 또는 datetime 후보) */
  readonly ambiguous?: readonly string[];
}

interface InternalToken {
  readonly kind: SaidKind;
  readonly start: number;
  readonly end: number;
  readonly ymd?: string;
  readonly hm?: string;
  readonly from?: string;
  readonly to?: string;
  readonly offsetDays?: number;
  readonly part?: DayPart;
  readonly ambiguous?: readonly string[];
}

const DAY_MS = 86400_000;
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;

const RELATIVE_OFFSETS: Readonly<Record<string, number>> = {
  오늘: 0,
  내일: 1,
  모레: 2,
  글피: 3,
  어제: -1,
  그제: -2,
  그저께: -2,
};

const NATIVE_DAYS: Readonly<Record<string, number>> = {
  하루: 1,
  이틀: 2,
  사흘: 3,
  나흘: 4,
  닷새: 5,
  엿새: 6,
  이레: 7,
};

const WEEK_OFFSETS: Readonly<Record<string, number>> = {
  이번: 0,
  다음: 1,
  담: 1,
  차: 1,
  다다음: 2,
  지난: -1,
  저번: -1,
};

const MONTH_OFFSETS: Readonly<Record<string, number>> = {
  이번: 0,
  다음: 1,
  담: 1,
  지난: -1,
  저번: -1,
};

const AM_MARKER = /^(?:오전|아침|새벽)$/;
const PM_MARKER = /^(?:오후|저녁|밤|낮|점심)$/;
const NON_DATE_UNIT =
  /^(?:점|개|명|번|회|단원|호|층|페이지|쪽|장|절|권|문제|문항|과|강|주차|학점|원|%|시간|분|초)/;
const BARE_WEEKDAY_PARTICLE = /^(?:까지|부터|쯤|경|에는|에도|에만|에서|에|은|는|도|만)(?![가-힣])/;
const NIGHT_PARTICLE =
  /^(?:에|에는|에도|에만|에서|까지|부터|쯤|경|마다|은|는|이|도|만|이나|나|으로|로|중)(?![가-힣])/;

const pad = (n: number) => String(n).padStart(2, '0');

function addDays(ymd: string, n: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

function validYmd(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function monthEnd(y: number, m: number): string {
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

function semesterEnd(today: string): string {
  const [y, m] = today.split('-').map(Number) as [number, number];
  return monthEnd(y, m <= 2 ? 2 : m <= 6 ? 6 : m <= 8 ? 8 : 12);
}

function resolveMonthDay(m: number, d: number, now: Date, today: string): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const year = Number(today.slice(0, 4));
  let ymd = validYmd(year, m, d);
  if (!ymd && m === 2 && d === 29) {
    const feb28 = validYmd(year, 2, 28);
    if (feb28 && dDay(feb28, now) < -180) ymd = validYmd(year + 1, 2, 29);
  } else if (ymd && dDay(ymd, now) < -180) {
    ymd = validYmd(year + 1, m, d);
  }
  return ymd;
}

function resolveDayOnly(day: number, today: string): string | null {
  if (day < 1 || day > 31) return null;
  let y = Number(today.slice(0, 4));
  let m = Number(today.slice(5, 7));
  for (let i = 0; i < 13; i++) {
    const ymd = validYmd(y, m, day);
    if (ymd && ymd >= today) return ymd;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return null;
}

function isCombiningOrJamoTail(code: number): boolean {
  return (
    (code >= 0x1160 && code <= 0x11ff) ||
    (code >= 0xd7b0 && code <= 0xd7ff) ||
    (code >= 0x0300 && code <= 0x036f)
  );
}

/** NFC 정규화하면서 각 NFC 인덱스가 원본 UTF-16 어느 자리에 해당하는지 표를 만든다 */
function normalizeWithMap(raw: string): { nfc: string; map: number[] | null } {
  const fast = raw.normalize('NFC');
  if (fast === raw) return { nfc: raw, map: null };
  let nfc = '';
  const map: number[] = [];
  let i = 0;
  while (i < raw.length) {
    const start = i;
    const cp = raw.codePointAt(i)!;
    i += cp > 0xffff ? 2 : 1;
    while (i < raw.length && isCombiningOrJamoTail(raw.charCodeAt(i))) {
      i += 1;
    }
    const piece = raw.slice(start, i).normalize('NFC');
    for (let k = 0; k < piece.length; k++) map.push(start);
    nfc += piece;
  }
  map.push(raw.length);
  return { nfc, map };
}

/**
 * 학생 말에서 날짜·시각·기간·기준 차이·때 말을 모두 찾아 글 속 순서대로 돌려준다.
 * 읽을 수 없으면 빈 배열이며 예외를 던지지 않는다.
 */
export function resolveSaid(text: string, now: Date): SaidItem[] {
  if (!text || !(now instanceof Date) || Number.isNaN(now.getTime())) return [];

  const { nfc, map } = normalizeWithMap(text);
  const today = seoulYmd(now);
  const mon = weekStart(now);
  const todayDow = -dDay(mon, now); // 0=월 .. 5=토, 6=일
  const todayYear = Number(today.slice(0, 4));
  const todayMonth = Number(today.slice(5, 7));

  const used = new Uint8Array(nfc.length);
  const tokens: InternalToken[] = [];

  const isFree = (start: number, end: number): boolean => {
    for (let i = start; i < end; i++) {
      if (used[i] !== 0) return false;
    }
    return true;
  };
  const block = (start: number, end: number): void => {
    for (let i = start; i < end; i++) used[i] = 1;
  };
  const push = (tok: InternalToken): void => {
    block(tok.start, tok.end);
    tokens.push(tok);
  };

  // 0. 비날짜 문맥 차단(URL, 이메일, 전화번호, 시간·일수 길이, 모순된 오전·오후, 한글 숫자 시각, 학점·평점)
  const BLOCKERS: readonly RegExp[] = [
    /https?:\/\/\S+|www\.\S+/gi,
    /[\w.+-]+@[\w-]+\.[\w.-]+/g,
    /(?<!\d)(?:01\d|0[2-9]\d?)[-.]\d{2,4}[-.]\d{3,4}(?!\d)/g,
    /(?<!\d)\d{1,3}\s*(?:일\s*(?:동안|간|째|치|차|연속|짜리|만에)|시간(?:\s*(?:동안|전|후|뒤))?)/g,
    /(?:(?:오전|아침|새벽)\s+(?:오후|저녁|밤|낮|점심)|(?:오후|저녁|밤|낮|점심)\s+(?:오전|아침|새벽))\s*\d{1,2}\s*시(?:\s*(?:\d{1,2}\s*분|반))?/g,
    /(?:(?:오전|오후|아침|점심|저녁|밤|새벽|낮)\s*)?[한두세네다섯여섯일곱여덟아홉열]\s*시(?!간)/g,
    /(?:학점|평점|평균|점수|GPA|gpa|ver\.?|v)\s*\d{1,2}\.\d{1,2}(?!\d)/g,
  ];
  for (const re of BLOCKERS) {
    for (const m of nfc.matchAll(re)) {
      block(m.index, m.index + m[0].length);
    }
  }

  // 1. 연·월·일 (YYYY년 M월 D일, YYYY-M-D, YYYY.M.D, YYYY/M/D)
  for (const m of nfc.matchAll(
    /(?<!\d)(\d{4})\s*(?:년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일|([-./])\s*(\d{1,2})\s*\4\s*(\d{1,2})(?!\d))(?:\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    block(start, end);
    const y = Number(m[1]);
    const mo = Number(m[2] ?? m[5]);
    const d = Number(m[3] ?? m[6]);
    const ymd = validYmd(y, mo, d);
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 2a. 이번/다음/지난 달 D일
  for (const m of nfc.matchAll(
    /(?:(이번|다음|지난|저번)|(?<![가-힣])(담))\s*달\s*(\d{1,2})\s*일(?:\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    block(start, end);
    const offset = MONTH_OFFSETS[(m[1] ?? m[2])!]!;
    const rawMonth = todayMonth - 1 + offset;
    const y = todayYear + Math.floor(rawMonth / 12);
    const mo = (((rawMonth % 12) + 12) % 12) + 1;
    const ymd = validYmd(y, mo, Number(m[3]));
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 2b. M월 D일
  for (const m of nfc.matchAll(
    /(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    block(start, end);
    const ymd = resolveMonthDay(Number(m[1]), Number(m[2]), now, today);
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 2c. M/D
  for (const m of nfc.matchAll(
    /(?<![\d/.-])(\d{1,2})\/(\d{1,2})(?![\d/.-])(?:\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    if (NON_DATE_UNIT.test(nfc.slice(end))) continue;
    block(start, end);
    const ymd = resolveMonthDay(Number(m[1]), Number(m[2]), now, today);
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 2d. M.DD (소수 "3.5"와 구분하기 위해 일은 두 자리이거나 (요일)이 붙은 경우만)
  for (const m of nfc.matchAll(
    /(?<![\d.])(\d{1,2})\.(\d{1,2})(?![\d.])(\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    if (m[2]!.length < 2 && !m[3]) continue;
    if (NON_DATE_UNIT.test(nfc.slice(end))) continue;
    block(start, end);
    const ymd = resolveMonthDay(Number(m[1]), Number(m[2]), now, today);
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 3. 상대 뒤/후 (사흘 뒤, 3일 후, 일주일 뒤, 2주 후)
  for (const m of nfc.matchAll(/(?<![가-힣])(하루|이틀|사흘|나흘|닷새|엿새|이레)\s*(?:뒤|후)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const n = NATIVE_DAYS[m[1]!]!;
    push({ kind: 'date', start, end, ymd: addDays(today, n) });
  }
  for (const m of nfc.matchAll(/(?<![\d.])(\d{1,3})\s*일\s*(?:뒤|후)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const n = Number(m[1]);
    if (n >= 1 && n <= 365) push({ kind: 'date', start, end, ymd: addDays(today, n) });
  }
  for (const m of nfc.matchAll(
    /(?<![\d가-힣])(?:(일|한|1)\s*주일?|(이|두)\s*주일?|(\d{1,2})\s*주일?)\s*(?:뒤|후)/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const n = m[1] ? 1 : m[2] ? 2 : Number(m[3]);
    if (n >= 1 && n <= 52) push({ kind: 'date', start, end, ymd: addDays(today, n * 7) });
  }

  // 4. 기준에서의 차이 (전날, 당일, 다음날, 하루 전, 이틀 전, N일 전, 일주일 전, N주 전)
  for (const m of nfc.matchAll(/(?<![가-힣])(당일|전\s?날|다음\s?날|이튿날)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const key = m[1]!.replace(/\s+/g, '');
    const offsetDays = key === '당일' ? 0 : key === '전날' ? -1 : 1;
    push({ kind: 'offset', start, end, offsetDays });
  }
  for (const m of nfc.matchAll(/(?<![가-힣])(하루|이틀|사흘|나흘|닷새|엿새|이레)\s*전/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    push({ kind: 'offset', start, end, offsetDays: -NATIVE_DAYS[m[1]!]! });
  }
  for (const m of nfc.matchAll(/(?<![\d.])(\d{1,3})\s*일\s*전/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const n = Number(m[1]);
    if (n >= 1 && n <= 365) push({ kind: 'offset', start, end, offsetDays: -n });
  }
  for (const m of nfc.matchAll(
    /(?<![\d가-힣])(?:(일|한|1)\s*주일?|(이|두)\s*주일?|(\d{1,2})\s*주일?)\s*전/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const n = m[1] ? 1 : m[2] ? 2 : Number(m[3]);
    if (n >= 1 && n <= 52) push({ kind: 'offset', start, end, offsetDays: -(n * 7) });
  }

  // 5a. 주 접두 요일 (이번 주 금요일, 다음 주 월요일, 다음주 화, 차주 화요일, 지난주 월요일)
  for (const m of nfc.matchAll(
    /(?:(다다음|이번|다음|지난|저번)(\s*주)?|(?<![가-힣])(담|차)(\s*주))\s*([월화수목금토일])(요일|욜)?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const hasJu = Boolean(m[2] || m[4]);
    const hasSuffix = Boolean(m[6]);
    if (!hasSuffix) {
      if (!hasJu) continue; // "이번 일" 같은 일반 말 제외
      const after = nfc.slice(end);
      if (/^[가-힣]/.test(after) && !BARE_WEEKDAY_PARTICLE.test(after)) continue; // "다음 주 수업" 제외
    }
    const weekKey = (m[1] ?? m[3])!;
    const weekOffset = WEEK_OFFSETS[weekKey]!;
    const idx = WEEKDAYS.indexOf(m[5] as (typeof WEEKDAYS)[number]);
    push({ kind: 'date', start, end, ymd: addDays(mon, weekOffset * 7 + idx) });
  }

  // 5b. 단독 요일 (금요일, 금욜, 금요일까지, 수요일에, 목요일부터, 금요일쯤)
  for (const m of nfc.matchAll(/([월화수목금토일])(?:요일|욜)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const idx = WEEKDAYS.indexOf(m[1] as (typeof WEEKDAYS)[number]);
    if (idx === todayDow) {
      push({ kind: 'date', start, end, ambiguous: [today, addDays(today, 7)] });
    } else {
      const diff = (idx - todayDow + 7) % 7;
      push({ kind: 'date', start, end, ymd: addDays(today, diff) });
    }
  }

  // 6. 상대 하루 (오늘·내일·모레·글피·어제·그제·그저께)
  for (const m of nfc.matchAll(/(오늘|내일|모레|글피|어제|(?<![가-힣])그저께|(?<![가-힣])그제)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    if (m[0] === '오늘' && nfc[end] === '날') continue;
    push({ kind: 'date', start, end, ymd: addDays(today, RELATIVE_OFFSETS[m[0]]!) });
  }

  // 7. 달 없는 날 (14일, 14일에, 14일까지, 17일(목))
  for (const m of nfc.matchAll(
    /(?<![\d.])(\d{1,2})\s*일(?!요일)(?:\s*\([월화수목금토일](?:요일)?\))?/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    block(start, end);
    const ymd = resolveDayOnly(Number(m[1]), today);
    if (ymd) tokens.push({ kind: 'date', start, end, ymd });
  }

  // 8a. 주말 기간 (주말, 이번 주말, 다음 주말)
  for (const m of nfc.matchAll(/(?:(다다음|이번|다음|지난|저번)\s*|(?<![가-힣])(담)\s*)?주말/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const key = m[1] ?? m[2];
    const weekOffset = key ? WEEK_OFFSETS[key]! : 0;
    const sat = addDays(mon, weekOffset * 7 + 5);
    const sun = addDays(mon, weekOffset * 7 + 6);
    const from = weekOffset === 0 && today > sat ? today : sat;
    push({ kind: 'range', start, end, from, to: sun });
  }

  // 8b. 주 기간 (이번 주, 다음 주, 다다음 주, 지난주)
  for (const m of nfc.matchAll(
    /(?:(다다음|이번|다음|지난|저번)\s*주|(?<![가-힣])(담|차)\s*주)(?!말)/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const weekOffset = WEEK_OFFSETS[(m[1] ?? m[2])!]!;
    if (weekOffset === 0) {
      // 평일은 오늘~이번 일요일, 토·일은 다가오는 7일(오늘 포함)
      const to = todayDow >= 5 ? addDays(today, 6) : addDays(mon, 6);
      push({ kind: 'range', start, end, from: today, to });
    } else {
      const from = addDays(mon, weekOffset * 7);
      push({ kind: 'range', start, end, from, to: addDays(from, 6) });
    }
  }

  // 8c. 달·학기 기간 (이번 달, 다음 달, 이번 학기)
  for (const m of nfc.matchAll(/(?:(이번|다음)|(?<![가-힣])(담))\s*달|이번\s*학기/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    if (m[0].includes('학기')) {
      push({ kind: 'range', start, end, from: today, to: semesterEnd(today) });
    } else if (m[1] === '이번') {
      push({ kind: 'range', start, end, from: today, to: monthEnd(todayYear, todayMonth) });
    } else {
      const ny = todayMonth === 12 ? todayYear + 1 : todayYear;
      const nm = (todayMonth % 12) + 1;
      push({ kind: 'range', start, end, from: validYmd(ny, nm, 1)!, to: monthEnd(ny, nm) });
    }
  }

  // 9a. 시계 시각 (오후 5시, 17시, 5시 반, 5시 30분, 07:05, 15:30)
  for (const m of nfc.matchAll(
    /(?:(오전|오후|아침|점심|저녁|밤|새벽|낮)\s*)?(?:(?<![\d.])(\d{1,2})\s*시(?!간)(?:\s*(?:(\d{1,2})\s*분|(반)))?|(?<![\d:.])(\d{1,2}):(\d{2})(?![\d:]))/g,
  )) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    block(start, end);
    const marker = m[1] ?? '';
    let hour: number;
    let minute: number;
    let leadingZero = false;
    if (m[5] !== undefined) {
      hour = Number(m[5]);
      minute = Number(m[6]);
      leadingZero = m[5].length === 2 && m[5].startsWith('0');
    } else {
      hour = Number(m[2]);
      minute = m[4] ? 30 : m[3] ? Number(m[3]) : 0;
    }
    if (hour > 23 || minute > 59) continue;
    if (marker !== '') {
      if (AM_MARKER.test(marker)) {
        if (hour > 12) continue;
        if (hour === 12) hour = 0;
      } else if (PM_MARKER.test(marker)) {
        if (hour > 12) continue;
        if (hour >= 1 && hour <= 11) hour += 12;
        else if (hour === 12 && marker === '밤') hour = 0;
      }
      tokens.push({ kind: 'time', start, end, hm: `${pad(hour)}:${pad(minute)}` });
    } else if (!leadingZero && hour >= 1 && hour <= 7) {
      // 오전·오후 없는 1~7시는 hm을 정하지 않고 ambiguous로 둔다
      tokens.push({
        kind: 'time',
        start,
        end,
        ambiguous: [`${pad(hour)}:${pad(minute)}`, `${pad(hour + 12)}:${pad(minute)}`],
      });
    } else {
      tokens.push({ kind: 'time', start, end, hm: `${pad(hour)}:${pad(minute)}` });
    }
  }

  // 9b. 자정·정오
  for (const m of nfc.matchAll(/(?<![가-힣])(자정|정오)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    push({ kind: 'time', start, end, hm: m[1] === '자정' ? '00:00' : '12:00' });
  }

  // 10. 때 말 (아침·점심·저녁·밤)
  for (const m of nfc.matchAll(/(아침|점심|저녁|밤)/g)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!isFree(start, end)) continue;
    const part = m[1] as DayPart;
    if (start > 0 && /[가-힣]/.test(nfc[start - 1]!) && used[start - 1] === 0) continue;
    if (part === '밤') {
      const after = nfc.slice(end);
      if (/^[가-힣]/.test(after) && !NIGHT_PARTICLE.test(after)) continue;
    }
    push({ kind: 'part', start, end, part });
  }

  tokens.sort((a, b) => a.start - b.start);

  // 인접한 날짜+시각 → datetime, 기준 차이+(때|시각) → offset 하나로 합친다
  const merged: InternalToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i]!;
    const next = tokens[i + 1];
    if (
      cur.kind === 'date' &&
      next?.kind === 'time' &&
      /^\s*(?:에\s*)?$/.test(nfc.slice(cur.end, next.start))
    ) {
      const bothAmbiguous = cur.ambiguous && next.ambiguous;
      merged.push({
        kind: 'datetime',
        start: cur.start,
        end: next.end,
        ...(cur.ymd ? { ymd: cur.ymd } : {}),
        ...(next.hm ? { hm: next.hm } : {}),
        ...(bothAmbiguous
          ? {
              ambiguous: cur.ambiguous.flatMap((d) => next.ambiguous!.map((t) => `${d} ${t}`)),
            }
          : cur.ambiguous
            ? { ambiguous: cur.ambiguous }
            : next.ambiguous
              ? { ambiguous: next.ambiguous }
              : {}),
      });
      i += 1;
      continue;
    }
    if (
      cur.kind === 'offset' &&
      next?.kind === 'part' &&
      /^\s*$/.test(nfc.slice(cur.end, next.start))
    ) {
      merged.push({
        kind: 'offset',
        start: cur.start,
        end: next.end,
        offsetDays: cur.offsetDays,
        part: next.part,
      });
      i += 1;
      continue;
    }
    if (
      cur.kind === 'offset' &&
      next?.kind === 'time' &&
      /^\s*(?:에\s*)?$/.test(nfc.slice(cur.end, next.start))
    ) {
      merged.push({
        kind: 'offset',
        start: cur.start,
        end: next.end,
        offsetDays: cur.offsetDays,
        ...(next.hm ? { hm: next.hm } : {}),
        ...(next.ambiguous ? { ambiguous: next.ambiguous } : {}),
      });
      i += 1;
      continue;
    }
    merged.push(cur);
  }

  return merged.map((tok) => {
    const start = map ? map[tok.start]! : tok.start;
    const end = map ? map[tok.end]! : tok.end;
    const item: SaidItem = {
      kind: tok.kind,
      phrase: text.slice(start, end),
      start,
      end,
      ...(tok.ymd !== undefined ? { ymd: tok.ymd } : {}),
      ...(tok.hm !== undefined ? { hm: tok.hm } : {}),
      ...(tok.from !== undefined ? { from: tok.from } : {}),
      ...(tok.to !== undefined ? { to: tok.to } : {}),
      ...(tok.offsetDays !== undefined ? { offsetDays: tok.offsetDays } : {}),
      ...(tok.part !== undefined ? { part: tok.part } : {}),
      ...(tok.ambiguous !== undefined ? { ambiguous: tok.ambiguous } : {}),
    };
    return item;
  });
}
