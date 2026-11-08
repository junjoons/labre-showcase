import { dDay, weekStart } from '../../../../../packages/shared/src/date/seoul';
import type { DeadlineItem, WeekView } from '../../data';

/** 마감 시각(서울 시각 ymd·time)이 지금 이후면 남은 마감이다. */
export function isRemaining(d: Pick<DeadlineItem, 'ymd' | 'time'>, now: Date): boolean {
  return Date.parse(`${d.ymd}T${d.time}:00+09:00`) >= now.getTime();
}

/** 남은 마감 수와 서울 기준 내일 날짜의 남은 마감 수. 채팅 헤더와 /week가 같은 함수를 쓴다. */
export function summarize(
  items: Pick<DeadlineItem, 'ymd' | 'time'>[],
  now: Date,
): { remaining: number; tomorrow: number } {
  const left = items.filter((d) => isRemaining(d, now));
  return { remaining: left.length, tomorrow: left.filter((d) => dDay(d.ymd, now) === 1).length };
}

/** 채팅 헤더 부제. 0인 부분은 숨기고 둘 다 0이면 null이라 줄을 숨긴다. */
export function headerSubtitle(s: { remaining: number; tomorrow: number }): string | null {
  const parts = [
    s.remaining > 0 ? `이번 주 마감 ${s.remaining}건` : '',
    s.tomorrow > 0 ? `내일 ${s.tomorrow}건` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

const flat = (w: WeekView) => [...w.deadlines, ...w.changes, ...w.needsCheck];

/** 이번 주 데이터로 요약한다. 내일이 다음 주(일요일)면 그 주를 한 번 더 읽어 내일 건수를 센다. */
export async function weekSummary(
  getWeek: (start?: string) => Promise<WeekView>,
  now: Date,
): Promise<{ remaining: number; tomorrow: number }> {
  const week = await getWeek();
  const s = summarize(flat(week), now);
  const tomorrowStart = weekStart(new Date(now.getTime() + 86400_000));
  if (tomorrowStart === week.start) return s;
  return {
    remaining: s.remaining,
    tomorrow: summarize(flat(await getWeek(tomorrowStart)), now).tomorrow,
  };
}
