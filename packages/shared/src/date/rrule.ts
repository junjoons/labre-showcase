// 루틴(D-59)의 작은 RRULE 전개기. RFC 5545의 부분집합만 받는다: FREQ=DAILY|WEEKLY|MONTHLY, BYDAY(요일만),
// BYMONTHDAY(1~31, -1은 말일), COUNT, UNTIL(UTC 'Z'). DTSTART는 규칙 글에 넣지 않고 dtstart_local(서울 벽시계
// 'YYYY-MM-DDTHH:MM')로 따로 둔다. 서울은 DST가 없어 벽시계 → UTC는 늘 -9시간이다.
// dtstart는 규칙에 맞을 때만 회차다(맞지 않으면 첫 회차가 아니다). COUNT는 dtstart부터 센다.
// 31일 같은 BYMONTHDAY는 그 날이 없는 달을 건너뛴다(RFC와 같다). 말일은 BYMONTHDAY=-1이다.

const OFFSET_MS = 9 * 3600_000;
const DAY_MS = 86400_000;
/** 전개 상한(일). 반복이 끝없이 맞지 않는 규칙에서 멈춘다(20년) */
const MAX_DAYS = 366 * 20;

export const RRULE_WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;
export type RRuleWeekday = (typeof RRULE_WEEKDAYS)[number];

export interface RRule {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  byday?: RRuleWeekday[];
  bymonthday?: number[];
  count?: number;
  until?: Date;
}

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const UNTIL = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;

/** 서울 벽시계 'YYYY-MM-DDTHH:MM' → 시각. 모양이 틀리거나 없는 날짜면 null */
export function seoulLocalToDate(local: string): Date | null {
  const m = LOCAL.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  if (mo < 1 || mo > 12 || h > 23 || mi > 59) return null;
  const utc = Date.UTC(y, mo - 1, d, h, mi);
  const back = new Date(utc);
  if (back.getUTCDate() !== d || back.getUTCMonth() !== mo - 1) return null;
  return new Date(utc - OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 시각 → 서울 벽시계 'YYYY-MM-DDTHH:MM' */
export function dateToSeoulLocal(d: Date): string {
  const s = new Date(d.getTime() + OFFSET_MS);
  return `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}T${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** UNTIL 값 모양(YYYYMMDDTHHMMSSZ) */
export function formatUntil(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** 부분집합 밖이거나 모양이 틀리면 null. DTSTART·INTERVAL·BYSETPOS 같은 다른 칸은 받지 않는다 */
export function parseRRule(text: string): RRule | null {
  if (typeof text !== 'string' || text.length === 0 || text.length > 200) return null;
  const seen = new Set<string>();
  let freq: RRule['freq'] | null = null;
  const rule: Partial<RRule> = {};
  for (const part of text.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (seen.has(key)) return null;
    seen.add(key);
    if (key === 'FREQ') {
      if (value !== 'DAILY' && value !== 'WEEKLY' && value !== 'MONTHLY') return null;
      freq = value;
    } else if (key === 'BYDAY') {
      const days = value.split(',');
      if (days.length === 0 || days.length > 7) return null;
      if (!days.every((d): d is RRuleWeekday => (RRULE_WEEKDAYS as readonly string[]).includes(d)))
        return null;
      if (new Set(days).size !== days.length) return null;
      rule.byday = days;
    } else if (key === 'BYMONTHDAY') {
      const days = value.split(',').map((d) => (/^-?\d{1,2}$/.test(d) ? Number(d) : Number.NaN));
      if (days.length === 0 || days.length > 31) return null;
      if (!days.every((d) => Number.isInteger(d) && ((d >= 1 && d <= 31) || d === -1))) return null;
      rule.bymonthday = days;
    } else if (key === 'COUNT') {
      if (!/^[1-9]\d{0,2}$/.test(value)) return null;
      rule.count = Number(value);
    } else if (key === 'UNTIL') {
      const m = UNTIL.exec(value);
      if (!m) return null;
      const [y, mo, d, h, mi, s] = m.slice(1).map(Number) as number[];
      const at = new Date(Date.UTC(y!, mo! - 1, d!, h!, mi!, s!));
      if (Number.isNaN(at.getTime()) || at.getUTCDate() !== d) return null;
      rule.until = at;
    } else return null;
  }
  if (!freq) return null;
  if (rule.count !== undefined && rule.until !== undefined) return null;
  if (freq === 'DAILY' && rule.bymonthday) return null;
  if (freq === 'WEEKLY' && rule.bymonthday) return null;
  if (freq === 'MONTHLY' && rule.byday) return null;
  return { freq, ...rule };
}

export function formatRRule(rule: RRule): string {
  const parts = [`FREQ=${rule.freq}`];
  if (rule.byday?.length) parts.push(`BYDAY=${rule.byday.join(',')}`);
  if (rule.bymonthday?.length) parts.push(`BYMONTHDAY=${rule.bymonthday.join(',')}`);
  if (rule.count !== undefined) parts.push(`COUNT=${rule.count}`);
  if (rule.until !== undefined) parts.push(`UNTIL=${formatUntil(rule.until)}`);
  return parts.join(';');
}

/** 그 날(서울 벽시계 날짜, UTC 필드로 읽음)이 규칙에 맞는지 */
function matches(rule: RRule, day: Date, start: Date): boolean {
  const weekday = RRULE_WEEKDAYS[(day.getUTCDay() + 6) % 7] as RRuleWeekday;
  if (rule.freq === 'DAILY') return !rule.byday || rule.byday.includes(weekday);
  if (rule.freq === 'WEEKLY') {
    const days = rule.byday ?? [RRULE_WEEKDAYS[(start.getUTCDay() + 6) % 7] as RRuleWeekday];
    return days.includes(weekday);
  }
  const date = day.getUTCDate();
  const last = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0)).getUTCDate();
  const want = rule.bymonthday ?? [start.getUTCDate()];
  return want.some((d) => (d === -1 ? date === last : date === d));
}

/**
 * dtstart부터 규칙의 회차를 차례로. after(그 시각 초과)보다 늦은 것만 limit개까지 돌려준다. COUNT·UNTIL은 dtstart부터
 * 센다. 규칙이나 dtstart가 틀리면 빈 배열
 */
export function occurrences(
  rule: RRule,
  dtstartLocal: string,
  options: { after?: Date; limit?: number } = {},
): Date[] {
  const start = seoulLocalToDate(dtstartLocal);
  if (!start) return [];
  const limit = options.limit ?? 1;
  const after = options.after?.getTime() ?? Number.NEGATIVE_INFINITY;
  // 벽시계 날짜를 UTC 필드로 다룬다
  const wall = new Date(start.getTime() + OFFSET_MS);
  const hh = wall.getUTCHours();
  const mm = wall.getUTCMinutes();
  const first = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate());
  const out: Date[] = [];
  let index = 0;
  for (let i = 0; i < MAX_DAYS && out.length < limit; i += 1) {
    const day = new Date(first + i * DAY_MS);
    if (!matches(rule, day, wall)) continue;
    const at = new Date(day.getTime() + (hh * 60 + mm) * 60_000 - OFFSET_MS);
    if (rule.until && at.getTime() > rule.until.getTime()) break;
    index += 1;
    if (rule.count !== undefined && index > rule.count) break;
    if (at.getTime() > after) out.push(at);
  }
  return out;
}

/** after 다음 회차. 끝났으면 null */
export function nextOccurrence(rule: RRule, dtstartLocal: string, after: Date): Date | null {
  return occurrences(rule, dtstartLocal, { after, limit: 1 })[0] ?? null;
}
