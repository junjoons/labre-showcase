import type { ChatSnapshot, ChatTable, TaskRow } from '../../data/supabase/chatTypes';
import type { ApprovalRow } from '../../data/supabase/chatTypes';
import {
  parseSchoolLoginRef,
  schoolLoginCardSchema,
  schoolLoginResultCardSchema,
  type SchoolLoginCardSite,
  type SchoolLoginCardVariant,
  type SchoolLoginResult,
} from '../../../../../packages/shared/src/schema/school-login-card';
import {
  parseStudentDeadlineRef,
  studentDeadlineCardSchema,
} from '../../../../../packages/shared/src/schema/student-deadline-card';
import {
  parseSubmissions,
  type SubmissionItem,
} from '../../../../../packages/shared/src/schema/submissions-card';
import { groupWorkSteps, mergeStep } from '../../data/supabase/workSteps';
import { approvalView, type ApprovalValue, type OrderDoneLine } from './approvalView';
import { parseDeadlineList, type DeadlineListSection } from './cards/deadlineListModel';
import { offerView, type OfferOp, type OfferState } from './cards/offerCardModel';
import { parseMarkdown } from './markdown';
import { buildStepsView, type StepsView } from './steps/stepsModel';

export type { ChatSnapshot };

export type SchoolLoginState = 'active' | 'done' | 'dismissed' | 'expired' | 'superseded';
export type SchoolAccountState = 'connected' | 'none' | 'wrong_item' | null;
export type LiveInput = ChatSnapshot & {
  /** 옛 입력: 한양대 계정 상태. 한양대 카드만 이것으로 접는다 */
  schoolAccount?: SchoolAccountState;
  /** 이미 연결된 사이트: 목록 사이트 키, 직접 넣은 주소는 origin 문자열(D-621) */
  connectedSites?: readonly string[];
};

export type LiveItem =
  /** plain: 템플릿·DB 필드(작업 제목 등)로 만든 문구라 Markdown 없이 글자 그대로 그린다(규칙 6) */
  | { id: string; kind: 'me' | 'labre'; text: string; read?: boolean; plain?: boolean }
  /** live: 넘겨받을 화면이 살아 있다(라이브 뷰 버튼). stalled: 넘겨받기가 시간이 지나 멈췄다 */
  | {
      id: string;
      kind: 'task';
      taskId: string;
      title: string;
      live: boolean;
      stalled: boolean;
      stage?: string | null;
      block?: TaskRow['block'];
      startedAtMs?: number;
    }
  | {
      id: string;
      kind: 'approval';
      taskId: string | null;
      approvalId: string;
      what: string;
      where: string;
      /** 넣을 값(evidence의 value:* 칸, 비밀 칸은 가려진 그대로). 페이지 글이라 글자 그대로 그린다 */
      values?: ApprovalValue[];
      /** 왜 묻는지 한 줄. 모르면 null */
      reason?: string | null;
      /** AI가 쓴 과제의 제출이라 AI 사용 허용과 표기 확인이 필요하다 */
      aiUse: boolean;
    }
  /**
   * 넘겨받기 카드 v2: 손댈 화면이 살아 있을 때만 항목이 있다(화면 없음·시간 초과는 항목 없음).
   * phase는 승인 evidence.phase: requested(처음) | controlling(학생이 '내가 할게'를 누른 뒤)
   */
  | {
      id: string;
      kind: 'handoff';
      taskId: string | null;
      reason: string;
      phase: 'requested' | 'controlling';
      /** 작업이 waiting_human이라 '다 했어요'(handoff_finish)를 보일 수 있다(D-279) */
      finishable: boolean;
    }
  | {
      id: string;
      kind: 'otp' | 'easy_auth';
      taskId: string | null;
      approvalId: string;
      reason: string;
    }
  | {
      id: string;
      kind: 'result';
      title: string;
      plain?: boolean;
      /** 지시 허가로 카드 없이 한 일(결정 10). 워커가 코드로 만든 줄이라 보고문과 따로 글자 그대로 그린다 */
      done?: OrderDoneLine[];
    }
  /** 기억 도구가 올린 카드(D-57). 작은 칩이다 */
  | { id: string; kind: 'memory_saved'; ref: string; body: string }
  | { id: string; kind: 'memory_forgotten'; refs: string[]; undo: boolean }
  /** 루틴 도구가 올린 카드(D-59). 설명과 다음 실행은 서버가 저장된 행에서 만든 값이다 */
  | {
      id: string;
      kind: 'routine_saved';
      ref: string;
      description: string;
      nextRuns: string[];
      status: 'active' | 'paused';
    }
  | { id: string; kind: 'routine_cancelled'; ref: string }
  /** 수업 정리가 끝났다는 말풍선 아래 작은 카드(card_ref lecture:<녹음 id>, D-220) */
  | { id: string; kind: 'lecture'; recordingId: string }
  /** 대화 안 학교 계정 연결 카드(card_ref school_login:<uuid>, P41) */
  | {
      id: string;
      kind: 'school_login';
      site: SchoolLoginCardSite;
      /** site가 custom일 때의 https origin */
      origin?: string;
      /** 학생이 부른 카드 */
      by?: 'student';
      cardId: string;
      expiresAt: string;
      variant: SchoolLoginCardVariant;
      state: SchoolLoginState;
    }
  /** 대화 안 마감 목록 카드(card_ref deadlines:..., D-491). 못 읽으면 글 말풍선으로 남긴다 */
  | {
      id: string;
      kind: 'deadlines';
      sections: DeadlineListSection[];
      footer: string[];
      /** card_ref 끝의 기간 이름('이번 주'). 없으면 null */
      period: string | null;
    }
  /** 대화 안 알림 제안 카드(messages.card.offer, D-492). 만료·이룸·뒤따른 학생 메시지가 있으면 closed */
  | {
      id: string;
      kind: 'offer';
      text: string;
      ref: string;
      op: OfferOp;
      expiresAtMs: number;
      state: OfferState;
    }
  /** 대화 안 일정 등록 확인 카드(card_ref deadline_saved:<항목 id>, D-496). 못 읽으면 글 말풍선으로 남긴다 */
  | {
      id: string;
      kind: 'deadline_saved';
      title: string;
      course: string | null;
      dueAt: string;
      timeUnknown: boolean;
    }
  /** 대화 안 제출 확인 카드(messages.card.submissions, D-497). 말풍선 바로 뒤에 붙는다 */
  | {
      id: string;
      kind: 'submissions';
      items: SubmissionItem[];
    }
  /** 라브레가 한 일(D-544). 일(work_ref) 하나당 한 행. view는 코드가 쓴 사실만 담고 시계를 안 쓴다 */
  | {
      id: string;
      kind: 'steps';
      workRef: string;
      view: StepsView;
      taskId: string | null;
      /** 이 묶음이 맡은 돌고 있는 작업의 열기·중지용 최소 값(D-549). 시계 값은 넣지 않는다 */
      task?: StepsTask;
    }
  /** 화면이 맨 아래에 붙이는 입력 중 말풍선. buildLive는 만들지 않는다 */
  | { id: string; kind: 'typing' };

/** 'steps' 행이 작업 진행 카드를 대신할 때 열기·중지 판정에 쓰는 최소 값(시계 값 없음). */
export interface StepsTask {
  taskId: string;
  live: boolean;
  stalled: boolean;
}

/** id가 같으면 바꾸고 없으면 붙인다. Realtime 행을 목록에 합친다. */
export function mergeRow<T extends { id: string | number }>(rows: T[], row: T): T[] {
  return rows.some((r) => r.id === row.id)
    ? rows.map((r) => (r.id === row.id ? row : r))
    : [...rows, row];
}

/** 시각 문자열을 ms 숫자로. Postgres의 마이크로초(.123456)와 +00:00 표기도 읽는다. 읽지 못하면 끝으로 보낸다. */
export function timeOf(iso: string | null | undefined): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  const frac = /\.(\d+)/.exec(iso);
  const base = Date.parse(iso.replace(/\.\d+/, ''));
  return Number.isNaN(base)
    ? Number.POSITIVE_INFINITY
    : base + (frac ? Number(`0.${frac[1]}`) * 1000 : 0);
}

type Entry = { at: number; item: LiveItem };

const MEMORY_REF = /^m[1-9][0-9]{0,5}$/;

/** messages.card가 기억 카드면 칩 항목으로. 모르는 종류나 모양이 틀린 카드는 null이라 글 말풍선으로 남는다 */
export function memoryChip(id: string, card: unknown): LiveItem | null {
  if (typeof card !== 'object' || card === null) return null;
  const c = card as Record<string, unknown>;
  if (c.type === 'memory_saved')
    return typeof c.ref === 'string' &&
      MEMORY_REF.test(c.ref) &&
      typeof c.body === 'string' &&
      c.body
      ? { id, kind: 'memory_saved', ref: c.ref, body: c.body }
      : null;
  if (c.type === 'memory_forgotten') {
    const refs = c.refs;
    return Array.isArray(refs) &&
      refs.length > 0 &&
      refs.every((r) => typeof r === 'string' && MEMORY_REF.test(r))
      ? { id, kind: 'memory_forgotten', refs: refs as string[], undo: c.undo === true }
      : null;
  }
  return null;
}

const ROUTINE_REF = /^r[1-9][0-9]{0,5}$/;

/** messages.card가 루틴 카드면 항목으로. 모양이 틀리면 null이라 글 말풍선으로 남는다 */
export function routineCard(id: string, card: unknown): LiveItem | null {
  if (typeof card !== 'object' || card === null) return null;
  const c = card as Record<string, unknown>;
  if (typeof c.ref !== 'string' || !ROUTINE_REF.test(c.ref)) return null;
  if (c.type === 'routine_cancelled') return { id, kind: 'routine_cancelled', ref: c.ref };
  if (c.type !== 'routine_saved') return null;
  const runs = c.next_runs;
  if (
    typeof c.description !== 'string' ||
    !c.description ||
    !Array.isArray(runs) ||
    !runs.every((r) => typeof r === 'string' && Number.isFinite(Date.parse(r)))
  )
    return null;
  return {
    id,
    kind: 'routine_saved',
    ref: c.ref,
    description: c.description,
    nextRuns: (runs as string[]).slice(0, 3),
    status: c.status === 'paused' ? 'paused' : 'active',
  };
}

const LECTURE_REF = /^lecture:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

type ParsedSchoolLoginCard = {
  id: string;
  site: SchoolLoginCardSite;
  origin?: string;
  by?: 'student';
  cardId: string;
  expiresAt: string;
  variant: SchoolLoginCardVariant;
};

/** card_ref가 school_login:<uuid>이고 card가 schoolLoginCardSchema에 맞으면 꺼낸다. 틀리면 null이라 글 말풍선 */
function schoolLoginCard(
  id: string,
  cardRef: string | null | undefined,
  card: unknown,
): ParsedSchoolLoginCard | null {
  const ref = parseSchoolLoginRef(cardRef);
  if (!ref || ref.kind !== 'card') return null;
  const parsed = schoolLoginCardSchema.safeParse(card);
  if (!parsed.success || parsed.data.card_id !== ref.cardId) return null;
  return {
    id,
    site: parsed.data.site,
    ...(parsed.data.origin !== undefined ? { origin: parsed.data.origin } : {}),
    ...(parsed.data.by !== undefined ? { by: parsed.data.by } : {}),
    cardId: parsed.data.card_id,
    expiresAt: parsed.data.expires_at,
    variant: parsed.data.variant,
  };
}

const RESULT_REF = 'result:';
const DEADLINES_REF = 'deadlines:';
/** 워커가 비밀번호 감지로 작업을 막고 남기는 안내 행. card.task_id로 그 작업과 이어진다 */
const SECURE_LOGIN_REF = 'secure_login';

/** card_ref가 deadlines:로 시작하는 out 행의 마감 목록 글을 카드로 읽는다. 못 읽으면 null이라 말풍선으로 남는다 */
function deadlinesCard(
  id: string,
  direction: string,
  cardRef: string | null | undefined,
  text: string,
): LiveItem | null {
  if (direction !== 'out' || !cardRef?.startsWith(DEADLINES_REF)) return null;
  const parsed = parseDeadlineList(text);
  if (!parsed) return null;
  // deadlines:<from>:<to>:<기간 이름> 모양에서 기간 이름만 쓴다(짧은 글일 때만)
  const period = cardRef.split(':').slice(3).join(':').trim();
  return {
    id,
    kind: 'deadlines',
    ...parsed,
    period: period && [...period].length <= 8 ? period : null,
  };
}

/** card_ref가 deadline_saved:<항목 id>이고 card가 스키마·item_id를 만족하는 out 행을 카드로 읽는다(D-496). 틀리면 null이라 말풍선 */
function deadlineSavedCard(
  id: string,
  direction: string,
  cardRef: string | null | undefined,
  card: unknown,
): LiveItem | null {
  if (direction !== 'out') return null;
  const itemId = parseStudentDeadlineRef(cardRef);
  if (!itemId) return null;
  const parsed = studentDeadlineCardSchema.safeParse(card);
  if (!parsed.success || parsed.data.item_id !== itemId) return null;
  return {
    id,
    kind: 'deadline_saved',
    title: parsed.data.title,
    course: parsed.data.course,
    dueAt: parsed.data.due_at,
    timeUnknown: parsed.data.time_unknown,
  };
}

/** messages.card.offer가 유효한 out 행을 알림 제안 카드로 읽는다(D-492). 아니면 null이라 말풍선으로 남는다 */
function offerCard(
  id: string,
  direction: string,
  body: string | null,
  card: unknown,
  nowMs: number,
): LiveItem | null {
  if (direction !== 'out' || !body) return null;
  const view = offerView(card, nowMs);
  if (!view) return null;
  return {
    id,
    kind: 'offer',
    text: body,
    ref: view.ref,
    op: view.op,
    expiresAtMs: view.expiresAtMs,
    state: view.done ? 'closed' : 'open',
  };
}

/** 작업 목표의 첫 줄만 제목으로 쓴다(뒤에 붙는 `끝: …`·`학생 말: …`·`[첨부 파일 …]` 줄은 뺀다) */
const titleOf = (goal: string | null) => goal?.split('\n')[0]?.trim() || '작업';

/** 첨부와 함께 보낸 말은 body가 비고 card.text에 있다(수신 루프가 같은 말로 작업을 또 만들지 않게) */
function textOf(m: ChatSnapshot['messages'][number]): string | null {
  if (m.body) return m.body;
  const card = m.card as { text?: unknown } | null;
  return typeof card?.text === 'string' && card.text ? card.text : null;
}

/**
 * 일(work_ref)마다 '한 일' 행 하나(D-544). 자리 시각 = 첫 행의 at. 학생 말에서 시작한 일('m:'+메시지 id)은
 * 서버 시각 오차로 줄이 자기 학생 말보다 위로 가지 않게 그 말의 created_at + 1ms 이상으로 둔다.
 * 줄이 하나도 없는 묶음은 행을 만들지 않는다.
 */
function stepsEntries(
  s: LiveInput,
  nowMs: number,
): { entries: Entry[]; coveredTaskIds: Set<string> } {
  const coveredTaskIds = new Set<string>();
  if (!s.workSteps || s.workSteps.length === 0) return { entries: [], coveredTaskIds };
  const created = new Map(s.messages.map((m) => [m.id, timeOf(m.created_at)]));
  const entries: Entry[] = [];
  for (const g of groupWorkSteps(s.workSteps)) {
    const view = buildStepsView(g);
    if (view.lines.length === 0) continue;
    for (const id of view.taskIds) coveredTaskIds.add(id);
    const running = stepsRunningTask(s, view.taskIds, nowMs);
    const task: StepsTask | undefined = running
      ? { taskId: running.id, ...taskScreen(s, running.id, nowMs) }
      : undefined;
    let at = timeOf(g.steps[0]!.at);
    const anchor = g.workRef.startsWith('m:') ? created.get(g.workRef.slice(2)) : undefined;
    if (anchor !== undefined && Number.isFinite(anchor)) at = Math.max(at, anchor + 1);
    entries.push({
      at,
      item: {
        id: `steps:${g.workRef}`,
        kind: 'steps',
        workRef: g.workRef,
        view,
        taskId: running?.id ?? view.taskIds[0] ?? null,
        ...(task ? { task } : {}),
      },
    });
  }
  return { entries, coveredTaskIds };
}

/**
 * 실제 행을 대화 항목으로. 메시지와 작업·승인 카드를 생성 시각 하나로 합친 단일 타임라인이다(같은 시각이면 id 순).
 * 워커 방향은 in/out이다. 승인 행에는 시각이 없어 자기 작업의 생성 시각 바로 뒤에 두고, 작업을 못 찾으면 끝에 둔다.
 */
export function buildLive(s: LiveInput, nowMs: number = Date.now()): LiveItem[] {
  const schoolAccount: SchoolAccountState = s.schoolAccount ?? null;
  const connectedSites = new Set(s.connectedSites ?? []);
  const loginResults = new Map<string, SchoolLoginResult>();
  for (const m of s.messages) {
    if (m.direction !== 'in') continue;
    const ref = parseSchoolLoginRef(m.card_ref);
    if (!ref || ref.kind !== 'result') continue;
    const parsed = schoolLoginResultCardSchema.safeParse(m.card);
    if (!parsed.success || parsed.data.card_id !== ref.cardId) continue;
    if (loginResults.get(ref.cardId) !== 'saved') {
      loginResults.set(ref.cardId, parsed.data.result);
    }
  }
  const reported = new Set<string>();
  const entries: Entry[] = [];
  for (const m of s.messages) {
    // 결과 행(school_login_result:<uuid>, direction in)은 짝 카드 상태 도출에만 쓰고 말풍선으로 내보내지 않는다(설계서 10-1).
    const slRef = parseSchoolLoginRef(m.card_ref);
    if (m.direction === 'in' && slRef?.kind === 'result') continue;
    const at = timeOf(m.created_at);
    const slCard = schoolLoginCard(m.id, m.card_ref, m.card);
    if (slCard) {
      entries.push({ at, item: { kind: 'school_login', ...slCard, state: 'active' } });
      continue;
    }
    const dsCard = deadlineSavedCard(m.id, m.direction, m.card_ref, m.card);
    if (dsCard) {
      entries.push({ at, item: dsCard });
      continue;
    }
    const text = textOf(m);
    if (!text) continue;
    const taskId = m.card_ref?.startsWith(RESULT_REF) ? m.card_ref.slice(RESULT_REF.length) : null;
    if (taskId) {
      // D-639: 결과 행(result:*)은 화면에 아무것도 만들지 않는다. 보고됨 표시만 남겨 지어낸 줄이 대신 생기지 않게 한다.
      reported.add(taskId);
      continue;
    }
    // 막힘 안내 행이 작업 id를 들고 있으면 그 작업의 보고다. 실패 문장이 따로 또 나오지 않는다.
    const blocked = (m.card as { task_id?: unknown } | null)?.task_id;
    if (m.card_ref === SECURE_LOGIN_REF && typeof blocked === 'string') reported.add(blocked);
    // 결과 카드는 끝난 작업의 보고 문장을 제목으로 쓴다. 실패·취소 보고는 문장으로 둔다.
    entries.push({
      at,
      item: memoryChip(m.id, m.card) ??
        routineCard(m.id, m.card) ??
        deadlinesCard(m.id, m.direction, m.card_ref, text) ??
        offerCard(m.id, m.direction, m.body, m.card, nowMs) ?? {
          id: m.id,
          kind: m.direction === 'in' ? 'me' : 'labre',
          text,
        },
    });
    // 수업 정리 알림 말풍선은 바로 아래에 그 녹음의 작은 카드가 붙는다(녹음 id 꼴이 아니면 말풍선만)
    const lecture = m.card_ref ? LECTURE_REF.exec(m.card_ref)?.[1] : undefined;
    if (lecture)
      entries.push({
        at: at + 0.0005,
        item: { id: `lecture-${m.id}`, kind: 'lecture', recordingId: lecture },
      });
    // 제출 확인 카드(D-497): direction out 행의 card.submissions가 유효하면 말풍선 바로 아래에 붙는다
    const submissions = m.direction === 'out' ? parseSubmissions(m.card) : null;
    if (submissions)
      entries.push({
        at: at + 0.0005,
        item: { id: `submissions-${m.id}`, kind: 'submissions', items: submissions },
      });
  }
  const steps = stepsEntries(s, nowMs);
  const taskAt = new Map<string, number>();
  for (const t of s.tasks) {
    const title = titleOf(t.goal);
    const created = timeOf(t.created_at);
    taskAt.set(t.id, created);
    if (reported.has(t.id)) continue;
    // 끝난 작업의 보고 카드는 끝난 시각에 놓는다. 끝난 시각이 없으면 생성 시각이다.
    const ended = t.finished_at ? timeOf(t.finished_at) : created;
    // D-639: 끝난·실패 작업의 완료·실패 줄은 만들지 않는다(결과는 Labre 말풍선 글로만).
    if (t.status === 'done' || t.status === 'failed') continue;
    if (t.status === 'cancelled')
      entries.push({
        at: ended,
        item: { id: `cancel-${t.id}`, kind: 'labre', text: `${title}을 멈췄어요.`, plain: true },
      });
    else if (!steps.coveredTaskIds.has(t.id)) {
      entries.push({
        at: created,
        item: {
          id: `task-${t.id}`,
          kind: 'task',
          taskId: t.id,
          title,
          ...taskScreen(s, t.id, nowMs),
          ...(t.stage ? { stage: t.stage, block: t.block ?? null, startedAtMs: created } : {}),
        },
      });
    }
  }
  for (const a of s.approvals) {
    if (a.status !== 'pending' || a.basis === 'order') continue;
    const reason = a.summary ?? '직접 해 주세요';
    // 인증번호와 간편인증은 라이브 뷰 대신 채팅 카드로 받는다. 워커가 쓰는 action 값이다.
    const chatKind = a.action === 'otp' || a.action === 'easy_auth' ? a.action : null;
    // 넘겨받기 카드 v2: 화면이 없는(stalled) 넘겨받기는 카드를 만들지 않는다
    if (a.tier === 'human' && !chatKind && !handoffLive(s, a, nowMs)) continue;
    const item: LiveItem =
      a.tier === 'human' && chatKind
        ? { id: `approval-${a.id}`, kind: chatKind, taskId: a.task_id, approvalId: a.id, reason }
        : a.tier === 'human'
          ? {
              id: `approval-${a.id}`,
              kind: 'handoff',
              taskId: a.task_id,
              reason,
              // handoffLive가 참이면 phase는 requested·controlling 중 하나다
              phase: evidenceField(a, 'phase') === 'controlling' ? 'controlling' : 'requested',
              finishable: s.tasks.some((t) => t.id === a.task_id && t.status === 'waiting_human'),
            }
          : {
              id: `approval-${a.id}`,
              kind: 'approval',
              taskId: a.task_id,
              approvalId: a.id,
              ...approvalView(a),
            };
    // 승인 행의 생성 시각(051)이 있으면 그 시각, 없거나 읽을 수 없으면 작업 바로 뒤(D-641)
    const own = timeOf(a.created_at);
    const created = a.task_id ? taskAt.get(a.task_id) : undefined;
    entries.push({
      at: Number.isFinite(own)
        ? own
        : created === undefined
          ? Number.POSITIVE_INFINITY
          : created + 0.001,
      item,
    });
  }
  entries.push(...steps.entries);
  // 같은 시각이면 말풍선·카드가 먼저, '한 일' 행이 그다음(D-544)
  const stepsFirst = (x: Entry, y: Entry) =>
    Number(x.item.kind === 'steps') - Number(y.item.kind === 'steps');
  const order = (x: Entry, y: Entry) =>
    x.at === y.at
      ? stepsFirst(x, y) !== 0
        ? stepsFirst(x, y)
        : x.item.id < y.item.id
          ? -1
          : x.item.id > y.item.id
            ? 1
            : 0
      : x.at < y.at
        ? -1
        : 1;
  const items = deriveOfferStates(
    deriveSchoolLoginStates(
      collapseRoutines(groupBubbles(entries.sort(order))),
      loginResults,
      schoolAccount,
      connectedSites,
      nowMs,
    ),
  );
  // 읽음은 학생이 보낸 가장 최근 말풍선 하나에만. 그 행의 read_at이 차 있을 때다.
  const lastMine = [...items].reverse().find((i) => i.kind === 'me');
  const readAt = new Map(s.messages.map((m) => [m.id, m.read_at]));
  return items.map((i) =>
    i.kind === 'me' ? { ...i, read: i === lastMine && Boolean(readAt.get(i.id)) } : i,
  );
}

/**
 * 한 답으로 이어 온 Labre 말풍선을 묶는 시각 차이 상한(D-236). 워커는 한 답의 말풍선을 쉬는 시간 없이
 * say()로 한 행씩 바로 저장한다(행 사이는 DB 저장 한 번 남짓, 보통 1초 미만). 먼저 보낸 말('확인해 볼게요')과 본 답 사이에는
 * 도구 실행과 모델 호출이 끼어 이보다 길다.
 */
export const BUBBLE_GROUP_MS = 2000;

type Text = Extract<LiveItem, { kind: 'me' | 'labre' }>;

/** 종류 칩('### <표시> <이름>' 줄, 서버 '[머리]' 줄)이 붙은 말풍선은 칩으로 종류를 구분하니 묶지 않는다 */
const hasChip = (i: Text) => !i.plain && parseMarkdown(i.text).some((b) => b.type === 'chip');

/**
 * 시간순 항목에서 연달아 온 Labre 글 말풍선을 하나로 묶는다(D-236, 앱 표시만. 워커·DB의 행은 그대로).
 * 사이에 다른 항목이 없고, 앞 행과 BUBBLE_GROUP_MS 안이고, 둘 다 칩·자기 카드가 없고, plain 여부가 같을 때만.
 * 글은 빈 줄 하나로 이어 서로 다른 문단이 되고, id는 첫 행 것이라 뒤에 행이 붙어도 화면 키가 그대로다.
 */
function groupBubbles(sorted: Entry[]): LiveItem[] {
  const out: LiveItem[] = [];
  let lastAt = Number.NaN;
  let open = false;
  sorted.forEach(({ at, item }, k) => {
    const next = sorted[k + 1]?.item;
    // 바로 뒤에 자기 카드(수업 카드·제출 확인 카드)가 붙는 말풍선
    const carded =
      (next?.kind === 'lecture' && next.id === `lecture-${item.id}`) ||
      (next?.kind === 'submissions' && next.id === `submissions-${item.id}`);
    const ok = item.kind === 'labre' && !carded && Number.isFinite(at) && !hasChip(item);
    const prev = out[out.length - 1];
    if (
      ok &&
      open &&
      prev?.kind === 'labre' &&
      Boolean(prev.plain) === Boolean(item.plain) &&
      at - lastAt <= BUBBLE_GROUP_MS
    )
      out[out.length - 1] = { ...prev, text: `${prev.text}\n\n${item.text}` };
    else out.push(item);
    open = ok;
    lastAt = at;
  });
  return out;
}

/**
 * 같은 알림 번호(ref)의 옛 'routine_saved' 카드를 정리한다(D-324, 앱 표시만. DB 행은 그대로).
 * 뒤에 같은 ref의 'routine_saved'가 있으면 앞 카드는 목록에서 빼고,
 * 뒤에 같은 ref의 'routine_cancelled'만 있으면 앞 카드를 'paused'(꺼짐)로 바꿔 보인다.
 * 'routine_cancelled' 카드와 다른 ref의 카드는 그대로 둔다.
 */
function collapseRoutines(items: LiveItem[]): LiveItem[] {
  const laterSaved = new Set<string>();
  const laterCancelled = new Set<string>();
  const out: LiveItem[] = [];
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]!;
    if (item.kind === 'routine_saved') {
      if (laterSaved.has(item.ref)) continue;
      laterSaved.add(item.ref);
      out.push(
        laterCancelled.has(item.ref) && item.status !== 'paused'
          ? { ...item, status: 'paused' }
          : item,
      );
    } else {
      if (item.kind === 'routine_cancelled') laterCancelled.add(item.ref);
      out.push(item);
    }
  }
  return out.reverse();
}

/** 카드가 겨냥한 사이트: 목록 사이트는 키, 직접 넣은 주소는 origin */
const loginSiteKey = (item: { site: SchoolLoginCardSite; origin?: string }): string =>
  item.site === 'custom' ? (item.origin ?? 'custom') : item.site;

/**
 * 계정 연결 카드의 상태를 도출한다(행을 고치지 않음). 뒤쪽(최신)부터 훑어 같은 사이트의 더 새 카드가 있으면 superseded.
 * 이미 연결된 사이트면 done이다. 다만 fix_password는 계정이 이미 있는 채로 비밀번호만 고치는 카드라 결과 행 saved로만 접힌다.
 */
function deriveSchoolLoginStates(
  items: LiveItem[],
  results: Map<string, SchoolLoginResult>,
  schoolAccount: SchoolAccountState,
  connectedSites: ReadonlySet<string>,
  nowMs: number,
): LiveItem[] {
  const seenSite = new Set<string>();
  const out: LiveItem[] = new Array(items.length);
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]!;
    if (item.kind !== 'school_login') {
      out[i] = item;
      continue;
    }
    const siteKey = loginSiteKey(item);
    const superseded = seenSite.has(siteKey);
    seenSite.add(siteKey);
    const result = results.get(item.cardId);
    const connected =
      item.variant !== 'fix_password' &&
      ((item.site === 'hanyang' && schoolAccount === 'connected') || connectedSites.has(siteKey));
    const state: SchoolLoginState =
      result === 'saved' || connected
        ? 'done'
        : result === 'cancelled'
          ? 'dismissed'
          : timeOf(item.expiresAt) <= nowMs
            ? 'expired'
            : superseded
              ? 'superseded'
              : 'active';
    out[i] = { ...item, state };
  }
  return out;
}

/** 제안 행 뒤에 학생 메시지(me)가 오면 그 제안은 closed로 닫는다(D-492). 뒤쪽부터 훑어 한 번에 판정 */
function deriveOfferStates(items: LiveItem[]): LiveItem[] {
  let seenStudent = false;
  const out: LiveItem[] = new Array(items.length);
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]!;
    if (item.kind === 'me') {
      seenStudent = true;
      out[i] = item;
    } else if (item.kind === 'offer') {
      out[i] = seenStudent && item.state === 'open' ? { ...item, state: 'closed' } : item;
    } else {
      out[i] = item;
    }
  }
  return out;
}

/**
 * 아직 열려 있는 알림 제안 중 가장 먼저 만료되는 시각(ISO). 없으면 null(D-492).
 * ChatScreen이 useExpiryTick에 넘겨 만료 시각을 지나는 순간 buildLive를 다시 계산하게 한다.
 */
export function nextOfferExpiry(
  s: Pick<ChatSnapshot, 'messages'>,
  nowMs: number = Date.now(),
): string | null {
  let lastStudentAt = Number.NEGATIVE_INFINITY;
  let lastStudentId = '';
  for (const m of s.messages) {
    if (m.direction !== 'in') continue;
    const slRef = parseSchoolLoginRef(m.card_ref);
    if (slRef?.kind === 'result') continue;
    if (!textOf(m)) continue;
    const at = timeOf(m.created_at);
    if (at > lastStudentAt || (at === lastStudentAt && m.id > lastStudentId)) {
      lastStudentAt = at;
      lastStudentId = m.id;
    }
  }
  let min = Number.POSITIVE_INFINITY;
  for (const m of s.messages) {
    if (m.direction !== 'out' || !m.body) continue;
    const at = timeOf(m.created_at);
    if (at < lastStudentAt || (at === lastStudentAt && m.id < lastStudentId)) continue;
    const view = offerView(m.card, nowMs);
    if (!view || view.done) continue;
    if (view.expiresAtMs > nowMs && view.expiresAtMs < min) min = view.expiresAtMs;
  }
  return Number.isFinite(min) ? new Date(min).toISOString() : null;
}

/** 입력 중 말풍선을 보일지. typing_until이 미래이고, 마지막 메시지가 답(out)이 아닐 때만. */
export function isTyping(s: ChatSnapshot, nowMs: number): boolean {
  const until = timeOf(s.typingUntil);
  if (!s.typingUntil || !Number.isFinite(until) || until <= nowMs) return false;
  const last = s.messages.reduce<ChatSnapshot['messages'][number] | null>(
    (a, m) => (a === null || timeOf(m.created_at) >= timeOf(a.created_at) ? m : a),
    null,
  );
  return last?.direction !== 'out';
}

/** conversation_state Realtime 행에서 typing_until을 꺼낸다. 삭제는 null. */
export function typingChange(c: { type: string; record: Record<string, unknown> }): string | null {
  return c.type === 'DELETE' ? null : ((c.record.typing_until as string | null) ?? null);
}

/** Realtime 행 하나를 대화 상태에 합친다. 모르는 표의 행은 상태를 그대로 둔다. */
export function applyChatChange(
  s: ChatSnapshot,
  c: { table: ChatTable | string; type: string; record: Record<string, unknown> },
): ChatSnapshot {
  switch (c.table) {
    case 'messages':
    case 'tasks':
    case 'approvals':
      return {
        ...s,
        [c.table]: mergeRow(
          s[c.table] as { id: string | number }[],
          c.record as { id: string | number },
        ),
      };
    case 'conversation_state':
      return { ...s, typingUntil: typingChange(c) };
    case 'work_steps':
      return { ...s, workSteps: mergeStep(s.workSteps ?? [], c.record) };
    default:
      return s;
  }
}

/** 푸시 탭이 가리키는 작업의 카드. 승인 카드가 있으면 그것, 없으면 그 작업의 가장 최근 카드. */
export function focusTarget(items: LiveItem[], taskId: string): string | null {
  const mine = items.filter((i) => 'taskId' in i && i.taskId === taskId);
  return (mine.find((i) => i.kind === 'approval') ?? mine[mine.length - 1])?.id ?? null;
}

export type ApprovalItem = Extract<LiveItem, { kind: 'approval' }>;

/**
 * 가장 최근 대기 승인 하나는 대화 목록이 아니라 입력창 바로 위에 선다(v3). 나머지는 목록 그대로.
 * 승인이 없으면 같은 배열을 돌려준다(행 재사용이 깨지지 않게).
 */
export function dockApproval<T extends { id: string; kind: string }>(
  items: T[],
): { list: T[]; docked: (T & ApprovalItem) | null } {
  let at = -1;
  for (let i = items.length - 1; i >= 0; i--)
    if (items[i]!.kind === 'approval') {
      at = i;
      break;
    }
  if (at < 0) return { list: items, docked: null };
  return {
    list: items.filter((_, i) => i !== at),
    docked: items[at] as T & ApprovalItem,
  };
}

/** 승인 대기 중에는 탭 바를 내린다. 대화 탭이 보일 때만(다른 탭으로 가 있으면 그대로) */
export function tabBarHidden(s: { focused: boolean; approvalPending: boolean }): boolean {
  return s.focused && s.approvalPending;
}

/**
 * 작업 카드의 라이브 뷰·중지 버튼. 그 작업의 승인이 대기 중이거나 멈춘 작업(D-295)이면 숨긴다.
 * 작업을 모르는 승인이면 어느 카드인지 몰라 숨긴다.
 */
export function taskActionsVisible(
  taskId: string,
  docked: { taskId: string | null } | null,
  stalled = false,
): boolean {
  if (stalled) return false;
  return !docked || (docked.taskId !== null && docked.taskId !== taskId);
}

const ACTIVE = new Set(['queued', 'running', 'waiting_approval', 'waiting_human']);

const OPEN_PHASE = new Set(['requested', 'controlling']);

/** 승인 행의 evidence 칸. loadChat은 같은 이름의 열로, Realtime 행은 evidence 통째로 온다 */
function evidenceField(a: ApprovalRow, key: 'phase' | 'deadline_at'): unknown {
  if (a[key] !== undefined) return a[key];
  const ev = a.evidence;
  return typeof ev === 'object' && ev !== null ? (ev as Record<string, unknown>)[key] : undefined;
}

/**
 * 넘겨받기 승인이 학생이 손댈 화면을 가리키는가. 워커 handoff.ts의 phase가 requested·controlling이고
 * deadline_at 전이며(null은 학생이 먼저 넘겨받음), 작업이 waiting_human일 때만(handoff_live_view RPC와 같은 조건).
 * phase가 없거나 parked·finished면 화면 없음으로 본다(구분할 값이 없으면 세션 없음).
 */
export function handoffLive(
  s: Pick<ChatSnapshot, 'tasks'>,
  a: ApprovalRow,
  nowMs: number,
): boolean {
  if (a.tier !== 'human' || a.status !== 'pending') return false;
  const phase = evidenceField(a, 'phase');
  if (typeof phase !== 'string' || !OPEN_PHASE.has(phase)) return false;
  const deadline = evidenceField(a, 'deadline_at');
  if (deadline !== null && !(typeof deadline === 'string' && timeOf(deadline) > nowMs))
    return false;
  const task = s.tasks.find((t) => t.id === a.task_id);
  return !task || task.status === 'waiting_human';
}

const CHAT_KIND = new Set(['otp', 'easy_auth']);

/**
 * 한 작업의 화면 상태. live: 살아 있는 넘겨받기 화면이 있다(라이브 뷰를 열 수 있다).
 * stalled: 넘겨받기를 기다리던 작업인데 화면이 없다(시간이 지나 대기 상태).
 */
export function taskScreen(
  s: Pick<ChatSnapshot, 'tasks' | 'approvals'>,
  taskId: string,
  nowMs: number,
): { live: boolean; stalled: boolean } {
  const handoffs = s.approvals.filter(
    (a) =>
      a.task_id === taskId &&
      a.tier === 'human' &&
      a.status === 'pending' &&
      a.basis !== 'order' &&
      !CHAT_KIND.has(a.action),
  );
  const live = handoffs.some((a) => handoffLive(s, a, nowMs));
  return { live, stalled: !live && handoffs.length > 0 };
}

/** 작업이 진행 중인가(라이브 뷰의 '중지'). 돌고 있는 상태이고 멈춘 넘겨받기가 아닐 때 */
export function taskRunning(
  s: Pick<ChatSnapshot, 'tasks' | 'approvals'>,
  taskId: string,
  nowMs: number,
): boolean {
  const task = s.tasks.find((t) => t.id === taskId);
  return Boolean(task && ACTIVE.has(task.status) && !taskScreen(s, taskId, nowMs).stalled);
}

/** 한 일 묶음의 taskIds 중 tasks 표에서 돌고 있는(taskRunning) 가장 최근 작업(D-549). 없으면 null */
export function stepsRunningTask(
  s: Pick<ChatSnapshot, 'tasks' | 'approvals'>,
  taskIds: readonly string[],
  nowMs: number = Date.now(),
): TaskRow | null {
  let best: TaskRow | null = null;
  for (const id of taskIds) {
    if (!taskRunning(s, id, nowMs)) continue;
    const task = s.tasks.find((t) => t.id === id);
    if (!task) continue;
    if (!best || timeOf(task.created_at) > timeOf(best.created_at)) best = task;
  }
  return best;
}

/** 작업 카드의 한 줄 상태(단계 목록 대신, D-262). 살아 있는 넘겨받기가 있으면 학생 차례(D-296). 멈춘 작업은 null이라 아래 넘겨받기 카드 한 곳에서만 멈춤 안내(D-295) */
export function taskStatusLine(stalled: boolean, handoffLive = false): string | null {
  return stalled ? null : handoffLive ? '직접 해 주실 차례예요' : '작업하고 있어요';
}

/** '작업 중' 칩이 가리킬 작업: 돌고 있는 작업 중 가장 최근 것(멈춘 작업 제외, D-295). 없으면 null(칩 없음) */
export function activeTaskId(
  s: Pick<ChatSnapshot, 'tasks' | 'approvals'>,
  nowMs: number = Date.now(),
): string | null {
  let best: TaskRow | null = null;
  for (const t of s.tasks)
    if (
      ACTIVE.has(t.status) &&
      !taskScreen(s, t.id, nowMs).stalled &&
      (!best || timeOf(t.created_at) >= timeOf(best.created_at))
    )
      best = t;
  return best?.id ?? null;
}
