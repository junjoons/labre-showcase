import type { TagTone } from '../../components/display';
import type { DeadlineItem } from '../../data';
import { deadlineColumn } from '../chat/cards/deadlineColumn';
import { itemBadge, rowSub } from './deadlineSub';

/** 오른쪽 열: 시각 + 칩 한 줄. 변경·확인 필요·선택 행은 그 칩이 D-day 칩 자리를 맡는다. */
export function rowColumn(
  item: DeadlineItem,
  now: Date,
): { time: string; chip: { label: string; tone: TagTone } } {
  const col = deadlineColumn(
    { ymd: item.ymd, time: item.time, timeUnknown: item.timeUnknown },
    now,
  );
  if (item.tag === '변경') return { ...col, chip: { label: '변경', tone: 'changed' } };
  if (item.tag === '확인 필요') return { ...col, chip: { label: '확인 필요', tone: 'check' } };
  if (item.tag === '선택') return { ...col, chip: { label: '선택', tone: 'na' } };
  return col;
}

/** 보조 줄: 출처 · (토론) · 부제. 시각은 오른쪽 열에 있어 부제에서 뺀다(같은 정보 두 번 금지). */
export function rowSubLine(item: DeadlineItem, now: Date): string {
  const sub = item.tag === '선택' ? '알림 없음 · 브리핑에만' : rowSub(item, now, false);
  return [item.source, itemBadge(item), sub].filter(Boolean).join(' · ');
}
