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

/**
 * 알림 분류. proactive: 마감·공지처럼 먼저 보내는 알림, task_response: 학생이 시작한 작업의
 * 승인·OTP·넘겨받기, ad: 나중을 위한 광고성 자리(지금은 보내는 곳이 없다), user_routine: 학생이 만든 루틴 알림(D-59,
 * Q-27). user_routine은 주 5건 예산(WEEKLY_PUSH_BUDGET)에 세지 않고 학생당 하루 USER_ROUTINE_DAILY_CAP건으로 막는다.
 */
export type NotifyCategory = 'proactive' | 'task_response' | 'ad' | 'user_routine';

/** true면 그 분류는 21~08시(서울)에 막는다 */
export type NightRules = Record<NotifyCategory, boolean>;

/**
 * 야간 규칙의 유일한 설정(Q-25, 2026-11-06 사용자 결정): 지금은 어떤 분류도 밤에 막지 않는다.
 * 분류별로 다시 켜는 곳은 여기 한 곳이다. 실사용자 배포 전 법률 검토로 확정한다(NEEDS_USER).
 */
export const NIGHT_BLOCK: NightRules = {
  proactive: false,
  task_response: false,
  ad: false,
  user_routine: false,
};

/** 학생이 만든 루틴 알림의 학생당 KST 하루 발송 상한(Q-27). 넘으면 그 회차는 skipped(cap) */
export const USER_ROUTINE_DAILY_CAP = 6;
/** 학생당 활성 루틴 상한(Q-27). 넘으면 schedule_routine이 {ok:false, reason:'limit'} */
export const MAX_ACTIVE_ROUTINES = 10;

/**
 * 루틴 알림 하나를 지금 보내도 되는지(D-59). sentToday는 오늘(서울) 이미 보낸 user_routine 수다. 야간 규칙은 분류
 * 설정(NIGHT_BLOCK.user_routine) 한 곳을 따르고 지금은 꺼져 있다(Q-25)
 */
export function userRoutineVerdict(
  sentToday: number,
  at: Date,
  rules: NightRules = NIGHT_BLOCK,
): { send: true } | { send: false; reason: 'cap' | 'night' } {
  if (sentToday >= USER_ROUTINE_DAILY_CAP) return { send: false, reason: 'cap' };
  if (isBlockedAt('user_routine', at, rules)) return { send: false, reason: 'night' };
  return { send: true };
}

/**
 * planNotifications의 sentBudgeted로 넘길 발송 시각. user_routine은 주 5건 예산에서 빠지고 p2(예산 대상)만 센다
 */
export function budgetedSends(sent: { category: NotifyCategory | NotifyKind; at: Date }[]): Date[] {
  return sent.filter((s) => s.category === 'p2').map((s) => s.at);
}

/** 학생이 시작한 작업이 학생을 기다릴 때의 푸시 종류(task_response, D-19) */
export type TaskPushType = 'handoff' | 'approval';

/**
 * task_response 푸시의 고정 문장(D-19, T-L9). 받는 값이 없어 주소, 호스트, 화면 문구, 멈춘 이유 원문이 들어갈
 * 자리가 없다. 탭하면 앱이 data의 type과 작업 id로 연다
 */
export const TASK_PUSH: Record<TaskPushType, { title: string; body: string; action: string }> = {
  handoff: {
    title: '직접 해 주실 단계가 있습니다',
    body: '앱에서 작업 화면을 열어 이어서 진행해 주세요.',
    action: '',
  },
  approval: {
    title: '승인이 필요합니다',
    body: '앱에서 승인 카드를 확인해 주세요.',
    action: '',
  },
};

/** 이 분류가 그 시각에 막히는지 */
export function isBlockedAt(
  category: NotifyCategory,
  d: Date,
  rules: NightRules = NIGHT_BLOCK,
): boolean {
  return rules[category] && isQuietHour(d);
}

/** 그 분류가 막히는 시각(서울 21~08시)이면 다음 08:00으로, 아니면 그대로 */
export function nextAllowedTime(
  d: Date,
  category: NotifyCategory = 'proactive',
  rules: NightRules = NIGHT_BLOCK,
): Date {
  if (!isBlockedAt(category, d, rules)) return d;
  // 0~8시면 오늘 08:00, 21시 이후면 다음 날 08:00
  const eightToday = Date.parse(`${seoulYmd(d)}T08:00:00+09:00`);
  return new Date(eightToday > d.getTime() ? eightToday : eightToday + DAY_MS);
}

/**
 * 발송 계획. 순수 함수.
 * - P3는 브리핑 전용.
 * - d1·change는 하루 한 슬롯으로 묶고 주간 예산에 세지 않는다.
 * - p2는 같은 마감일끼리 한 건으로 묶고 주 5건 예산을 넘으면 브리핑으로 보낸다.
 * - 발송 시각은 rules가 막는 분류의 21~08시를 피한다(현재 설정은 막지 않음).
 * @param sentBudgeted 이미 보낸 예산 대상(p2) 푸시의 발송 시각들
 */
export function planNotifications(
  candidates: NotifyCandidate[],
  sentBudgeted: Date[] = [],
  rules: NightRules = NIGHT_BLOCK,
): NotifyPlan {
  const briefing: string[] = [];
  const slots = new Map<string, PushPlan>();
  const groups = new Map<string, PushPlan>();

  for (const c of [...candidates].sort((a, b) => a.sendAt.getTime() - b.sendAt.getTime())) {
    if (c.kind === 'p3') {
      briefing.push(c.id);
      continue;
    }
    const at = nextAllowedTime(c.sendAt, 'proactive', rules);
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
