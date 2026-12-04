// 루틴(D-59) 템플릿. 날짜·시각·제목은 모두 저장된 행(DB 값)에서 온다(규칙 6). 앱(D-60)도 describeRoutine을 같이 쓴다.
// 약속 문구(PROMISE)를 쓰지 않고, 학생이 준 문구 말고는 고정 문장이다.
import { formatDay, seoulYmd } from '../date/seoul';
import { parseRRule, seoulLocalToDate, type RRuleWeekday } from '../date/rrule';
import type {
  RoutineAction,
  RoutineCard,
  RoutineEventFilter,
  RoutineEventOffset,
  RoutineStatus,
  RoutineTrigger,
} from '../schema/routine';

const OFFSET_MS = 9 * 3600_000;
const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAY_KO: Record<RRuleWeekday, string> = {
  MO: '월',
  TU: '화',
  WE: '수',
  TH: '목',
  FR: '금',
  SA: '토',
  SU: '일',
};

/** 서울 HH:MM */
export function seoulHm(at: Date): string {
  const s = new Date(at.getTime() + OFFSET_MS);
  return `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** 11/10(화) 15:00 */
export function shortWhen(at: Date): string {
  const ymd = seoulYmd(at);
  return `${formatDay(ymd, at, 'short')} ${seoulHm(at)}`;
}

/** 설명에 쓰는 루틴 칸(DB 행과 같은 이름) */
export interface RoutineView {
  title: string;
  trigger_type: RoutineTrigger;
  run_at: string | null;
  rrule: string | null;
  dtstart_local: string | null;
  event_offset: RoutineEventOffset | null;
  event_filter: RoutineEventFilter | null;
  action: RoutineAction;
  status?: RoutineStatus;
}

function minutesText(total: number): string {
  if (total % 1440 === 0) return `${total / 1440}일`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

function whenText(r: RoutineView): string {
  if (r.trigger_type === 'once') {
    return r.run_at ? shortWhen(new Date(r.run_at)) : '한 번';
  }
  if (r.trigger_type === 'event') {
    const offset = r.event_offset;
    if (!offset) return '마감 때';
    const only = r.event_filter?.item_types.includes('all') === false ? ' (출결 반영만)' : '';
    if ('minutes_before' in offset) return `마감 ${minutesText(offset.minutes_before)} 전${only}`;
    const day =
      offset.day_offset === 0
        ? '마감 당일'
        : offset.day_offset === -1
          ? '마감 전날'
          : `마감 ${-offset.day_offset}일 전`;
    return `${day} ${offset.time}${only}`;
  }
  const rule = r.rrule ? parseRRule(r.rrule) : null;
  const start = r.dtstart_local ? seoulLocalToDate(r.dtstart_local) : null;
  if (!rule || !start) return '반복';
  const time = seoulHm(start);
  let head: string;
  if (rule.freq === 'DAILY') head = `매일 ${time}`;
  else if (rule.freq === 'WEEKLY') {
    const days = rule.byday ?? [];
    head = `매주 ${days.map((d) => WEEKDAY_KO[d]).join('·')} ${time}`;
  } else {
    const days = rule.bymonthday ?? [];
    head = `매달 ${days.map((d) => (d === -1 ? '말일' : `${d}일`)).join('·')} ${time}`;
  }
  if (rule.count !== undefined) head += ` · ${rule.count}번`;
  if (rule.until) head += ` · ${formatDay(seoulYmd(rule.until), rule.until, 'short')}까지`;
  return head;
}

function whatText(r: RoutineView): string {
  switch (r.action.content) {
    case 'custom':
      return r.title;
    case 'deadlines_today':
      return '그날 마감';
    case 'deadlines_week':
      return '이번 주 마감';
    case 'deadline_items':
      return r.trigger_type === 'event' && r.event_offset && 'time' in r.event_offset
        ? '그날 마감 묶음'
        : '마감 알림';
  }
}

/** 루틴 한 줄 설명. 예: "매주 월 09:00 · 이번 주 마감", "마감 당일 08:00 · 그날 마감 묶음" */
export function describeRoutine(r: RoutineView): string {
  return `${whenText(r)} · ${whatText(r)}`;
}

/**
 * 시스템 기본 알림(학생이 만든 것이 아니라 끄거나 바꿀 수 없다). ARCH 4.9. system:weekly는 보내는 코드가 없어(D-254)
 * 앱 기본 알림 행(apps/app routineModel, 앱 레인)이 지워질 때까지만 남긴다. 서버 문구와 모델에는 SENT_SYSTEM_ROUTINES만 쓴다
 */
export const SYSTEM_ROUTINES = [
  { ref: 'system:d1', description: '마감 전날 18:00 · 다음 날 마감 묶음' },
  { ref: 'system:weekly', description: '매주 월 08:30 · 이번 주 마감 브리핑' },
] as const;

/** 실제로 보내는 기본 알림(D-254). 마감 전날 묶음은 auto-sync가 d1Text로 보낸다 */
export const SENT_SYSTEM_ROUTINES = [SYSTEM_ROUTINES[0]] as const;

function nextLine(nextRuns: Date[], event: boolean): string | null {
  if (nextRuns.length > 0) return `다음: ${nextRuns.slice(0, 3).map(shortWhen).join(', ')}`;
  return event ? '지금은 해당하는 마감이 없어요.' : null;
}

/** schedule_routine 성공 카드. 저장한 행을 다시 읽은 값으로만 만든다 */
export function routineSavedMessage(
  ref: string,
  view: RoutineView,
  nextRuns: Date[],
): { body: string; card: RoutineCard } {
  const description = describeRoutine(view);
  const next = nextLine(nextRuns, view.trigger_type === 'event');
  return {
    body: [`알림을 만들었어요: ${description}`, next].filter(Boolean).join('\n'),
    card: {
      type: 'routine_saved',
      ref,
      description,
      next_runs: nextRuns.slice(0, 3).map((d) => d.toISOString()),
      status: 'active',
    },
  };
}

/** update_routine 성공 카드. 끄면 "껐어요", 켜거나 바꾸면 "바꿨어요" */
export function routineUpdatedMessage(
  ref: string,
  view: RoutineView,
  nextRuns: Date[],
): { body: string; card: RoutineCard } {
  const description = describeRoutine(view);
  const paused = view.status === 'paused';
  const next = paused ? null : nextLine(nextRuns, view.trigger_type === 'event');
  return {
    body: [`${paused ? '알림을 껐어요' : '알림을 바꿨어요'}: ${description}`, next]
      .filter(Boolean)
      .join('\n'),
    card: {
      type: 'routine_saved',
      ref,
      description,
      next_runs: paused ? [] : nextRuns.slice(0, 3).map((d) => d.toISOString()),
      status: paused ? 'paused' : 'active',
    },
  };
}

/** cancel_routine 카드. 되돌리기는 앱 카드가 한다(24시간) */
export function routineCancelledMessage(
  ref: string,
  view: RoutineView,
): { body: string; card: RoutineCard } {
  return {
    body: `알림을 취소했어요: ${describeRoutine(view)}`,
    card: { type: 'routine_cancelled', ref },
  };
}

const STATUS_KO: Partial<Record<RoutineStatus, string>> = {
  paused: '꺼짐',
  cancelled: '취소됨',
  completed: '끝남',
  failed: '멈춤',
};

/** list_routines 화면 글. 학생 루틴 뒤에 기본 알림을 붙인다 */
export function routineListText(
  rows: { ref: string; view: RoutineView; next: Date | null }[],
): string {
  const lines = [rows.length > 0 ? `만든 알림 ${rows.length}개예요.` : '만든 알림은 없어요.'];
  for (const r of rows) {
    const status = r.view.status ? STATUS_KO[r.view.status] : undefined;
    const next = r.next && r.view.status === 'active' ? ` (다음 ${shortWhen(r.next)})` : '';
    lines.push(`- ${describeRoutine(r.view)}${status ? ` · ${status}` : ''}${next}`);
  }
  lines.push('', '기본 알림', ...SENT_SYSTEM_ROUTINES.map((s) => `- ${s.description}`));
  return lines.join('\n');
}

/** 대상이 둘 이상일 때 고르게 하는 글 */
export function routineChoiceText(views: RoutineView[]): string {
  return ['어느 알림인가요?', ...views.map((v) => `- ${describeRoutine(v)}`)].join('\n');
}

export const ROUTINE_LIMIT_TEXT =
  '알림은 10개까지 만들 수 있어요. 안 쓰는 알림을 지우면 새로 만들 수 있어요.';
/**
 * 알림 저장 실패(D-132 H1). 쉬운 이유 + 사과, 학생에게 다시 말하라고 넘기지 않고 다시 할지는 질문 한 번. 같은 대화에서 연달아
 * 실패하면 routines/tools가 둘째 줄과 번갈아 쓴다(같은 줄 되풀이 금지)
 */
export const ROUTINE_SAVE_FAILED =
  '죄송해요, 제 쪽 저장에 잠깐 문제가 생겨서 알림을 못 만들었어요. 지금 다시 해 볼까요?';
export const ROUTINE_SAVE_FAILED_AGAIN =
  '이번에도 제 쪽 저장이 안 돼서 알림이 안 만들어졌어요. 불편하게 해서 죄송해요. 한 번 더 해 볼까요?';
export const ROUTINE_SECRET_REPLY = '비밀번호 같은 값은 알림에 넣지 않아요.';
export const ROUTINE_NOT_FOUND = '그 알림을 찾지 못했어요.';
export const ROUTINE_TIME_PASSED = '그 시각은 이미 지났어요. 다른 때를 말해 주세요.';
/** 놓친 회차가 있었을 때 다음 대화 답에 붙이는 한 줄(D-59) */
export const MISSED_ROUTINE_LINE = '잠시 연결이 끊겨 제때 못 보낸 알림이 있어요.';
/** 30분 넘게 늦게 보내는 알림의 머리말 */
export const LATE_PREFIX = '늦게 알려 드려요.';

/** 되묻기. ampm은 보기 둘(예: 오전 3시, 오후 3시) */
export function routineClarifyText(
  question: 'ampm' | 'time' | 'date' | 'weekday',
  options: string[] = [],
): string {
  if (question === 'ampm' && options.length === 2)
    return `${options[0]}인가요, ${options[1]}인가요?`;
  if (question === 'date') return '어느 날 알려 드릴까요?';
  if (question === 'weekday') return '무슨 요일마다 할까요?';
  return '몇 시에 알려 드릴까요?';
}

/** notify(custom) 알림의 대화방 글. late면 머리말을 붙인다 */
export function routineNotifyText(title: string, text: string | null, late: boolean): string {
  const lines = [
    late ? LATE_PREFIX : null,
    `[알림] ${title}`,
    text && text !== title ? text : null,
  ];
  return lines.filter(Boolean).join('\n');
}

export type RoutineOfferOp = 'create' | 'update' | 'pause' | 'cancel';
export type RoutineOfferTone = 'haeyo' | 'banmal';

export interface RoutineOfferQuestionInput {
  op: RoutineOfferOp;
  tone?: RoutineOfferTone;
  when?: string;
  title?: string | null;
  quoteTitle?: boolean;
  oldWhen?: string;
  newWhen?: string;
}

/** 마지막 글자 기준 조사 '으로'/'로' (한글 받침 없음·ㄹ은 '로', 숫자 0·3·6은 '으로', 그 밖은 '로') */
function euroRo(text: string): '으로' | '로' {
  if (!text) return '로';
  const last = text[text.length - 1]!;
  if (last === '0' || last === '3' || last === '6') return '으로';
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    return jong === 0 || jong === 8 ? '로' : '으로';
  }
  return '로';
}

/**
 * 알림 제안 묻는 줄(D-335). when·oldWhen·newWhen은 호출자가 계산해 둔 한국어 때 글이다.
 * 필수 입력이 비면 빈 문자열을 돌려준다.
 */
export function routineOfferQuestion(o: RoutineOfferQuestionInput): string {
  const banmal = o.tone === 'banmal';
  const when = o.when?.trim() ?? '';
  const title = o.title?.trim() ?? '';
  const oldWhen = o.oldWhen?.trim() ?? '';
  const newWhen = o.newWhen?.trim() ?? '';

  switch (o.op) {
    case 'create': {
      if (!when) return '';
      const end = banmal ? '알려 줄까?' : '알려 드릴까요?';
      return o.quoteTitle && title ? `${when}에 "${title}" ${end}` : `${when}에 ${end}`;
    }
    case 'update': {
      if (!newWhen || !title) return '';
      const end = banmal ? '바꿔 줄까?' : '바꿔 드릴까요?';
      const head = oldWhen ? `${oldWhen}에 맞춰 둔 "${title}" 알림을` : `"${title}" 알림을`;
      return `${head} ${newWhen}${euroRo(newWhen)} ${end}`;
    }
    case 'pause': {
      if (!title) return '';
      return `"${title}" 알림은 잠깐 ${banmal ? '꺼 둘까?' : '꺼 둘까요?'}`;
    }
    case 'cancel': {
      if (!title) return '';
      return `"${title}" 알림은 ${banmal ? '없애 줄까?' : '없애 드릴까요?'}`;
    }
  }
}
