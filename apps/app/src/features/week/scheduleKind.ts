import type { DeadlineItem } from '../../data/types';

export type ScheduleKind = 'assignment' | 'discussion' | 'event' | 'reminder';

const KIND_WORD = {
  assignment: '과제',
  discussion: '토론',
  event: '일정',
  reminder: '알림',
} as const satisfies Record<ScheduleKind, string>;

/**
 * 마감 항목의 일정 종류(D-520).
 * - LMS 항목 중 과제·출결 영상은 'assignment', 토론은 'discussion'.
 * - 그 밖(source가 LMS가 아니거나 itemKind 없음)은 'event'.
 * - 알림(WeekReminder)은 호출하는 쪽이 'reminder'를 직접 쓴다.
 */
export function scheduleKind(item: Pick<DeadlineItem, 'source' | 'itemKind'>): ScheduleKind {
  if (item.source !== 'LMS') return 'event';
  if (item.itemKind === 'discussion') return 'discussion';
  if (item.itemKind === 'assignment' || item.itemKind === 'video') return 'assignment';
  return 'event';
}

export function kindWord(kind: ScheduleKind): (typeof KIND_WORD)[ScheduleKind] {
  return KIND_WORD[kind];
}
