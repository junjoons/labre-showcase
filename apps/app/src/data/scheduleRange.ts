import { weekStart } from '../../../../packages/shared/src/date/seoul';
import type { WeekReminder } from './types';

const DAY_MS = 86_400_000;
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 실제 있는 YYYY-MM-DD 날짜인지 검사한다. */
export function isValidYmd(ymd: string): boolean {
  if (!YMD_RE.test(ymd)) return false;
  const ms = Date.parse(`${ymd}T00:00:00Z`);
  if (Number.isNaN(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === ymd;
}

/**
 * 서울 기준 양 끝 포함 날짜 범위 [fromYmd, toYmd]를
 * UTC ISO 반열린 구간 [fromIso, toExclusiveIso)로 바꾼다.
 * 날짜가 잘못됐거나 fromYmd > toYmd이면 null.
 */
export function seoulRangeBounds(
  fromYmd: string,
  toYmd: string,
): { fromIso: string; toExclusiveIso: string } | null {
  if (!isValidYmd(fromYmd) || !isValidYmd(toYmd) || fromYmd > toYmd) return null;
  const fromIso = new Date(`${fromYmd}T00:00:00+09:00`).toISOString();
  const toExclusiveIso = new Date(Date.parse(`${toYmd}T00:00:00+09:00`) + DAY_MS).toISOString();
  return { fromIso, toExclusiveIso };
}

/**
 * 서울 기준 [fromYmd, toYmd]가 걸치는 모든 주의 월요일 YYYY-MM-DD 목록(오름차순).
 * 날짜가 잘못됐거나 fromYmd > toYmd이면 빈 배열.
 */
export function overlappingMondays(fromYmd: string, toYmd: string): string[] {
  if (!isValidYmd(fromYmd) || !isValidYmd(toYmd) || fromYmd > toYmd) return [];
  const first = weekStart(new Date(`${fromYmd}T12:00:00+09:00`));
  const last = weekStart(new Date(`${toYmd}T12:00:00+09:00`));
  const out: string[] = [];
  for (
    let ms = Date.parse(`${first}T00:00:00Z`), end = Date.parse(`${last}T00:00:00Z`);
    ms <= end;
    ms += 7 * DAY_MS
  ) {
    out.push(new Date(ms).toISOString().slice(0, 10));
  }
  return out;
}

/**
 * [fromYmd, toYmd]가 걸치는 월요일마다 getWeekReminders를 불러 합치고,
 * 범위 밖 회차는 잘라 시각 오름차순으로 돌려준다. 실패한 주는 빈 목록으로 다룬다.
 */
export async function collectScheduleReminders(
  fromYmd: string,
  toYmd: string,
  getWeekReminders: (monday: string) => Promise<WeekReminder[]>,
): Promise<WeekReminder[]> {
  const mondays = overlappingMondays(fromYmd, toYmd);
  if (mondays.length === 0) return [];
  const weeks = await Promise.all(
    mondays.map((m) => getWeekReminders(m).catch(() => [] as WeekReminder[])),
  );
  const seen = new Set<string>();
  const out: WeekReminder[] = [];
  for (const list of weeks) {
    for (const r of list) {
      if (r.ymd < fromYmd || r.ymd > toYmd) continue;
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      out.push(r);
    }
  }
  out.sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.seq - b.seq || a.id.localeCompare(b.id),
  );
  return out;
}
