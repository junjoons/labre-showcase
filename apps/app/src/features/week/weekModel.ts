import type { DeadlineItem, WeekReminder, WeekView } from '../../data';

export type WeekEntry =
  { kind: 'deadline'; item: DeadlineItem } | { kind: 'reminder'; item: WeekReminder };

export interface WeekDay {
  ymd: string;
  entries: WeekEntry[];
}

function compareEntries(a: WeekEntry, b: WeekEntry): number {
  const byTime = a.item.time.localeCompare(b.item.time);
  if (byTime !== 0) return byTime;
  return (a.kind === 'deadline' ? 0 : 1) - (b.kind === 'deadline' ? 0 : 1);
}

/**
 * 이번 주·다음 주 날짜 묶음 모델:
 * - '변경'·'확인 필요' 마감은 상단 별도 카드로 빠지므로 날짜 묶음에서 제외한다.
 * - 날짜(ymd) 오름차순으로 묶고, 같은 날 안에서는 시각(time) 오름차순으로 마감과 리마인더를 섞는다(같은 시각이면 마감 먼저).
 * - 리마인더만 있는 날도 날짜 묶음을 만든다.
 */
export function buildWeekDays(
  deadlines: readonly DeadlineItem[],
  reminders: readonly WeekReminder[],
): WeekDay[] {
  const byDay = new Map<string, WeekEntry[]>();
  const push = (ymd: string, entry: WeekEntry) => {
    const list = byDay.get(ymd);
    if (list) list.push(entry);
    else byDay.set(ymd, [entry]);
  };

  for (const d of deadlines) {
    if (d.undated || !d.ymd) continue;
    if (d.tag === '변경' || d.tag === '확인 필요') continue;
    push(d.ymd, { kind: 'deadline', item: d });
  }
  for (const r of reminders) {
    push(r.ymd, { kind: 'reminder', item: r });
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ymd, entries]) => ({ ymd, entries: entries.sort(compareEntries) }));
}

/** 이번 주에 마감(변경·확인 필요 포함)도 리마인더도 없을 때만 빈 화면을 보인다. */
export function isWeekEmpty(
  week: Pick<WeekView, 'deadlines' | 'changes' | 'needsCheck'>,
  reminders: readonly WeekReminder[],
): boolean {
  return (
    week.deadlines.length + week.changes.length + week.needsCheck.length + reminders.length === 0
  );
}

/** 리마인더 행 보조 줄: trigger 유형에 따른 짧은 안내. */
export function reminderSubLine(trigger: WeekReminder['trigger']): string {
  switch (trigger) {
    case 'once':
      return '내 알림';
    case 'recurring':
      return '내 알림 · 반복';
    case 'event':
      return '내 알림 · 마감 전';
  }
}
