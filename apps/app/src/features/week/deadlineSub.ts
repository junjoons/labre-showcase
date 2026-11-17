import { formatDay, seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import type { DeadlineItem } from '../../data/types';

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
const EDGE = /^[\s·:：\-–—,/|]+|[\s·:：\-–—,/|]+$/g;

/** 할 일 문구에서 제목과 같은 부분을 뺀다. 남는 게 없으면 빈 문자열. */
export function todoWithoutTitle(todo: string, title: string): string {
  if (!norm(title)) return todo;
  if (norm(todo) === norm(title)) return '';
  const at = todo.toLowerCase().indexOf(title.trim().toLowerCase());
  if (at < 0) return todo;
  return (todo.slice(0, at) + ' ' + todo.slice(at + title.trim().length))
    .replace(EDGE, '')
    .replace(/\s+/g, ' ');
}

/** /week 카드 부제. 제목을 되풀이하지 않는다. */
export function deadlineSub(time: string, todo: string, title: string): string {
  return [time, todoWithoutTitle(todo, title)].filter(Boolean).join(' · ');
}

/** 행 표지. 토론만 붙인다(D-74). */
export function itemBadge(item: DeadlineItem): '토론' | null {
  return item.itemKind === 'discussion' ? '토론' : null;
}

/**
 * /week 행 부제(D-74). 열리는 날이 미래인 과제·토론은 "M/D(요일) 시작 ~ M/D(요일) HH:MM 마감",
 * 영상은 길이를 붙인다. 그 밖은 deadlineSub 그대로.
 */
export function rowSub(item: DeadlineItem, now: Date, withTime = true): string {
  const opens =
    item.opensAt && Date.parse(item.opensAt) > now.getTime() ? new Date(item.opensAt) : null;
  // 시각 미정(user_items.due_time_unknown)이면 날짜만 말한다(23:59는 지어낸 시각이다)
  const time = item.timeUnknown ? '' : item.time;
  const head = opens
    ? `${formatDay(seoulYmd(opens), now, 'short')} 시작 ~ ${[formatDay(item.ymd, now, 'short'), time, '마감'].filter(Boolean).join(' ')}`
    : deadlineSub(withTime ? time : '', item.todo, item.title);
  const minutes = item.itemKind === 'video' && item.minutes ? `영상 ${item.minutes}분` : '';
  return [head, minutes].filter(Boolean).join(' · ');
}
