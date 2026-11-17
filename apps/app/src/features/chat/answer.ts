import { dDay, formatDay, weekStart } from '../../../../../packages/shared/src/date/seoul';
import type { Clock, DataProvider, DeadlineItem } from '../../data/types';

export const FALLBACK =
  '이번 주 마감 중에는 관련된 게 없어요. 새 공지가 올라오면 해당되는지 확인하고 알려드릴게요.';

const DAY_MS = 86400_000;

const line = (d: DeadlineItem, now: Date) =>
  `· ${[formatDay(d.ymd, now, 'short'), d.timeUnknown ? '' : d.time, d.title].filter(Boolean).join(' ')}`;

const weekOffset = (now: Date, weeks: number) =>
  weekStart(new Date(now.getTime() + weeks * 7 * DAY_MS));

async function weekAnswer(data: DataProvider, now: Date, next: boolean): Promise<string> {
  const week = await data.getWeek(weekOffset(now, next ? 1 : 0));
  const items = [...week.deadlines, ...week.changes]
    .filter((d) => next || dDay(d.ymd, now) >= 0)
    .sort((a, b) => `${a.ymd}${a.time}`.localeCompare(`${b.ymd}${b.time}`));
  const label = next ? '다음 주' : '이번 주 남은';
  if (items.length === 0) return `${label} 마감은 없어요.`;
  return [`${label} 마감 ${items.length}건이에요.`, ...items.map((d) => line(d, now))].join('\n');
}

async function mtAnswer(data: DataProvider, now: Date): Promise<string> {
  for (let i = 0; i < 4; i++) {
    const week = await data.getWeek(weekOffset(now, i));
    const hit = [...week.deadlines, ...week.changes, ...week.needsCheck].find((d) =>
      /MT|엠티/.test(d.title),
    );
    if (hit) return `${line(hit, now)}\n${hit.todo}`;
  }
  return 'MT 신청 관련 공지는 아직 없어요. 올라오면 알려드릴게요.';
}

export async function answer(text: string, data: DataProvider, clock: Clock): Promise<string> {
  const now = clock.now();
  if (/다음/.test(text)) return weekAnswer(data, now, true);
  if (/(MT|엠티)/.test(text)) return mtAnswer(data, now);
  if (/(이번|마감|과제|영상)/.test(text)) return weekAnswer(data, now, false);
  return FALLBACK;
}
