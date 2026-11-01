import { isQuietHour, seoulYmd, weekStart } from './date/seoul';

export const WEEKLY_PUSH_BUDGET = 5;
const HOUR_MS = 3600_000;
const DAY_MS = 24 * HOUR_MS;

/** d1: 마감 전날 푸시, change: 기한 변경, p2: 그 외 푸시, p3: 선택 일정(브리핑 전용) */
export type NotifyKind = 'd1' | 'change' | 'p2' | 'p3';

export interface NotifyCandidate {
  id: string;
  kind: NotifyKind;
  /** 마감일 YYYY-MM-DD (서울). 같은 날 마감 묶기에 쓴다 */
  dueYmd: string;
  /** 원하는 발송 시각 */
  sendAt: Date;
}

export interface PushPlan {
  ids: string[];
  sendAt: Date;
}

export interface NotifyPlan {
  push: PushPlan[];
  /** 푸시하지 않고 브리핑에만 싣는 id (P3, 예산 초과분) */
  briefing: string[];
}

/** 21~08시(서울)면 다음 08:00으로, 아니면 그대로 */
export function nextAllowedTime(d: Date): Date {
  if (!isQuietHour(d)) return d;
  // 0~8시면 오늘 08:00, 21시 이후면 다음 날 08:00
  const eightToday = Date.parse(`${seoulYmd(d)}T08:00:00+09:00`);
  return new Date(eightToday > d.getTime() ? eightToday : eightToday + DAY_MS);
}

/**
 * 발송 계획. 순수 함수.
 * - P3는 브리핑 전용.
 * - d1·change는 하루 한 슬롯으로 묶고 주간 예산에 세지 않는다.
 * - p2는 같은 마감일끼리 한 건으로 묶고 주 5건 예산을 넘으면 브리핑으로 보낸다.
 * - 모든 발송 시각은 21~08시를 피한다.
 * @param sentBudgeted 이미 보낸 예산 대상(p2) 푸시의 발송 시각들
 */
export function planNotifications(
  candidates: NotifyCandidate[],
  sentBudgeted: Date[] = [],
): NotifyPlan {
  const briefing: string[] = [];
  const slots = new Map<string, PushPlan>();
  const groups = new Map<string, PushPlan>();

  for (const c of [...candidates].sort((a, b) => a.sendAt.getTime() - b.sendAt.getTime())) {
    if (c.kind === 'p3') {
      briefing.push(c.id);
      continue;
    }
    const at = nextAllowedTime(c.sendAt);
    const slotKey = seoulYmd(at);
    const map = c.kind === 'p2' ? groups : slots;
    const key = c.kind === 'p2' ? c.dueYmd : slotKey;
    const hit = map.get(key);
    if (hit) hit.ids.push(c.id);
    else map.set(key, { ids: [c.id], sendAt: at });
  }

  const used = new Map<string, number>();
  for (const d of sentBudgeted) {
    const w = weekStart(d);
    used.set(w, (used.get(w) ?? 0) + 1);
  }

  const push = [...slots.values()];
  for (const g of [...groups.values()].sort((a, b) => a.sendAt.getTime() - b.sendAt.getTime())) {
    const w = weekStart(g.sendAt);
    const n = used.get(w) ?? 0;
    if (n >= WEEKLY_PUSH_BUDGET) {
      briefing.push(...g.ids);
    } else {
      used.set(w, n + 1);
      push.push(g);
    }
  }
  push.sort((a, b) => a.sendAt.getTime() - b.sendAt.getTime());
  return { push, briefing };
}
