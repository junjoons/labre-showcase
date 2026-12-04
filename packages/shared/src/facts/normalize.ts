/**
 * 시각·날짜 표현 정규화(순수, Asia/Seoul). "점심쯤"→12:00처럼 코드가 계산해 code_computed 이름표에 실제 뜻을 준다.
 * 낱말 표는 services/worker/src/routines/resolver.ts parseTime과 같은 값이다(아침 08:00·점심 12:00·저녁 18:00·밤 21:00).
 * 애매하면 추측하지 않고 null이다(맨 "3시", 한글 숫자 "세 시", 달 없는 "5일").
 */
import { resolveDay } from '../date/relative';
import { seoulYmd } from '../date/seoul';

const pad = (n: number) => String(n).padStart(2, '0');

const AM = /오전|아침|새벽/;
const PM = /오후|저녁|밤|낮|점심/;
const HANGUL_HOUR = /[한두세네다섯여섯일곱여덟아홉열]\s*시/;
const CLOCK =
  /(?:(오전|오후|아침|점심|저녁|밤|새벽|낮)\s*)?(\d{1,2})\s*시(?:\s*(?:(\d{1,2})\s*분|(반)))?|(\d{1,2}):(\d{2})/;
const WORDS: ReadonlyArray<readonly [RegExp, string]> = [
  [/정오/, '12:00'],
  [/자정/, '00:00'],
  [/아침/, '08:00'],
  [/점심/, '12:00'],
  [/저녁/, '18:00'],
  [/밤/, '21:00'],
];

export interface TimeOfDay {
  readonly hhmm: string;
  readonly matched: string;
}

export function normalizeTimeOfDay(text: string): TimeOfDay | null {
  const t = text.normalize('NFC');
  if (HANGUL_HOUR.test(t)) return null;
  const m = CLOCK.exec(t);
  if (m) {
    let hour: number;
    let minute: number;
    let marker = '';
    let leadingZero = false;
    if (m[5] !== undefined) {
      hour = Number(m[5]);
      minute = Number(m[6]);
      leadingZero = m[5].length === 2 && m[5].startsWith('0');
    } else {
      hour = Number(m[2]);
      minute = m[4] ? 30 : m[3] ? Number(m[3]) : 0;
      marker = m[1] ?? '';
    }
    if (hour > 23 || minute > 59) return null;
    if (marker !== '') {
      if (AM.test(marker)) {
        if (hour === 12) hour = 0;
        else if (hour > 12) return null;
      } else if (PM.test(marker)) {
        if (hour > 12) return null;
        if (hour >= 1 && hour <= 11) hour += 12;
        else if (hour === 12 && marker === '밤') hour = 0;
      }
    } else if (!(hour === 0 || hour >= 7 || leadingZero)) {
      return null; // 1~6시는 오전·오후를 알 수 없다
    }
    return { hhmm: `${pad(hour)}:${pad(minute)}`, matched: m[0] };
  }
  for (const [re, hhmm] of WORDS) {
    const w = re.exec(t);
    if (w) return { hhmm, matched: w[0] };
  }
  return null;
}

export interface NormalizedDate {
  readonly ymd: string;
  readonly matched: string;
  /** 올해 그 날짜가 이미 지났다. 쓰는 쪽이 판단한다 */
  readonly past?: true;
}

const DATE_EXPR =
  /오늘|내일|모레|글피|(?:이번|다다음|다음)\s*주\s*[월화수목금토일](?:요일)?|(\d{1,2})\s*월\s*(\d{1,2})\s*일/;

export function normalizeDate(text: string, nowMs: number): NormalizedDate | null {
  const t = text.normalize('NFC');
  const m = DATE_EXPR.exec(t);
  if (!m) return null;
  const now = new Date(nowMs);
  if (m[1] === undefined) {
    const day = resolveDay(m[0], now);
    return day ? { ymd: day.ymd, matched: m[0] } : null;
  }
  const today = seoulYmd(now);
  const year = Number(today.slice(0, 4));
  const month = Number(m[1]);
  const day = Number(m[2]);
  const ymd = `${year}-${pad(month)}-${pad(day)}`;
  const check = new Date(`${ymd}T00:00:00Z`);
  if (
    Number.isNaN(check.getTime()) ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ymd < today ? { ymd, matched: m[0], past: true } : { ymd, matched: m[0] };
}

/**
 * 인용 안의 표현을 정규화한 결과가 값과 같으면 true. 쓰는 문이 "인용과 값이 묶였는지" 판정한다.
 * slot이 reminder.* 면 시각(HH:MM), deadline.* 면 날짜(YYYY-MM-DD, nowMs 필요)로 비교한다. 그 밖은 false.
 */
export function derivesFrom(quote: string, value: string, slot: string, nowMs?: number): boolean {
  if (slot.startsWith('reminder.')) return normalizeTimeOfDay(quote)?.hhmm === value;
  if (slot.startsWith('deadline.')) {
    return nowMs !== undefined && normalizeDate(quote, nowMs)?.ymd === value;
  }
  return false;
}
