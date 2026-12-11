import { semesterStart, weekStart } from '../../../../../packages/shared/src/date/seoul';
import {
  schoolLoginCardRef,
  schoolLoginCardSchema,
  schoolLoginCardSiteSchema,
  schoolLoginResultCardSchema,
  schoolLoginResultRef,
  type SchoolLoginCard,
  type SchoolLoginCardSite,
  type SchoolLoginResult,
} from '../../../../../packages/shared/src/schema/school-login-card';
import {
  schoolLoginCardBody,
  schoolLoginResultBody,
} from '../../../../../packages/shared/src/templates/school-login';
import { looksLikeSecret } from '../../../../../services/worker/src/interaction/secret';
import {
  expandWeekReminders,
  type ReminderRoutineRow,
  type ReminderRunRow,
} from '../../features/week/reminderWeek';
import type {
  AiConsent,
  DataProvider,
  DeadlineItem,
  DeadlineSource,
  MemoryItem,
  MemoryOrigin,
  MemoryOverview,
  OverdueSummary,
  Profile,
  ServiceStatus,
  UsageWeek,
  ReportReason,
  RoutineItem,
  RoutineSet,
  WeekReminder,
  WeekView,
} from '../types';
import { latestIso } from '../syncLabel';
import { collectScheduleReminders, seoulRangeBounds } from '../scheduleRange';
import type { LectureDecision, LectureItem, LectureNotes } from '../lecture';
import {
  LECTURE_ITEM_SELECT,
  LECTURE_NOTES_SELECT,
  toLectureItem,
  toLectureNotes,
  type LectureItemRow,
  type LectureNotesRow,
} from './lectureRows';
import {
  HttpError,
  type RecordingCreate,
  type RecordingRow,
  type RecordingStatus,
  type SignedPart,
  type StoredPart,
} from '../recordings';
import type { ChatFile, ChatSnapshot, ChatTable } from './chatTypes';
import { WORK_STEP_SELECT, toWorkStep, type WorkStepRow } from './workSteps';
import {
  subscribeTables,
  subscribeTaskSteps,
  type RealtimeDeps,
  type TableChange,
  type TaskStep,
} from './realtime';

async function defaultSha256(bytes: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', bytes as unknown as ArrayBuffer);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface SupabaseDeps {
  url: string;
  anonKey: string;
  /** 첨부 해시. 기본은 crypto.subtle. */
  sha256?: (bytes: Uint8Array) => Promise<string>;
  /** 로그인 세션의 access token. 없으면 anon 키로만 부른다(RLS가 막는다). */
  getToken: () => Promise<string | null>;
  fetch?: typeof fetch;
  openSocket?: RealtimeDeps['openSocket'];
}

// 워커의 approvals.status 값과 같다('denied').
export type ApprovalDecision = 'approved' | 'denied';
export type ApprovalScope = 'once' | 'task' | 'until' | 'always';

const MEMORY_ORIGINS: MemoryOrigin[] = [
  'student_said',
  'card_pick',
  'code_computed',
  'external',
  'model_inferred',
];
const MEMORY_KINDS: MemoryItem['kind'][] = ['rule', 'like', 'dislike', 'pattern', 'entity', 'fact'];
const REASONS: ReportReason[] = ['not-target', 'done', 'wrong-date', 'other'];
const SOURCES: Record<string, DeadlineSource> = {
  lms: 'LMS',
  academic: '학사',
  dept: '학과',
  college: '공과대학',
  council: '학생회',
  oral: '구두',
  student: '직접',
};
const DAY = 86400000;
const KST = 9 * 3600000;

function seoulParts(iso: string): { ymd: string; time: string } {
  const s = new Date(new Date(iso).getTime() + KST).toISOString();
  return { ymd: s.slice(0, 10), time: s.slice(11, 16) };
}

interface ItemRow {
  id: string;
  title: string;
  course: string | null;
  kind: string | null;
  due_at: string | null;
  reason: string | null;
  response: string | null;
  status?: string | null;
  // 020(D-73) 칸. 이전 서버 응답에는 없거나 null이다.
  item_type?: string | null;
  opens_at?: string | null;
  submitted?: boolean | null;
  lms_url?: string | null;
  duration_sec?: number | null;
  // 028(D-203) 칸. 이전 서버 응답에는 없거나 null이다.
  submitted_at?: string | null;
  // 030(D-217) 칸. 이전 서버 응답에는 없다(없으면 false).
  due_time_unknown?: boolean | null;
  // 046(D-517) 칸. 이전 서버 응답에는 없거나 null이다.
  summary_title?: string | null;
  summary_what?: string | null;
  summary_where?: string | null;
  // 049 칸. 이전 서버 응답에는 없거나 null이다.
  summary_scope?: string | null;
  summary_bring?: string | null;
  notice_items: {
    todo: string;
    evidence: string | null;
    notices: {
      previous_due_at: string | null;
      confidence: number | string | null;
      raw_documents: { url: string | null } | null;
    } | null;
  } | null;
}

/** 대기 승인 조회 열. created_at(051)은 phase 조각 앞에 둔다(D-641) */
const PENDING_APPROVAL_COLUMNS =
  'id,task_id,tier,action,summary,status,kinds:evidence->kinds,fields:evidence->fields,changed:evidence->changed,ai_submission:evidence->ai_submission,phase:evidence->phase,deadline_at:evidence->deadline_at';
const PENDING_APPROVAL_COLUMNS_WITH_CREATED = PENDING_APPROVAL_COLUMNS.replace(
  'status,',
  'status,created_at,',
);

const LEGACY_ITEM_SELECT =
  'id,title,course,kind,due_at,reason,response,status,item_type,opens_at,submitted,lms_url,duration_sec,due_time_unknown,notice_items(todo,evidence,notices(previous_due_at,confidence,raw_documents(url)))';
const ITEM_SELECT = `${LEGACY_ITEM_SELECT},summary_title,summary_what,summary_where,submitted_at`;
const ITEM_SELECT_049 = `${ITEM_SELECT},summary_scope,summary_bring`;
/** 새 select부터 옛 select까지, 400이면 한 단계씩 물러난다 */
const ITEM_SELECT_STEPS = [ITEM_SELECT_049, ITEM_SELECT, LEGACY_ITEM_SELECT];

const trimmed = (v: string | null | undefined): string => (typeof v === 'string' ? v.trim() : '');

/** 워커가 제출한 과제·토론에 쓰는 status(D-73). 이번 주 목록에서 뺀다(결정 a) */
const DONE_STATUS = '완료';
const DISCARDED_STATUS = '폐기';
const OVERDUE_LIMIT = 3;

/** LMS 항목 주소는 https만 연다. 그 밖(javascript: 등)이나 공백이 섞이면 버린다 */
const safeHttps = (u: string | null | undefined): string =>
  u && /^https:\/\/[^\s/]+(\/\S*)?$/.test(u) ? u : '';

function lmsKind(r: ItemRow): DeadlineItem['itemKind'] {
  if (r.item_type === 'assignment' || r.item_type === 'discussion') return r.item_type;
  // 워커는 영상(출결 항목)에만 출결 사유를 적는다.
  return r.reason === '출결 반영' || r.reason === '출결 대상 아님' ? 'video' : undefined;
}

export function toDeadline(r: ItemRow): DeadlineItem {
  const undated = r.due_at == null || r.due_at === '';
  const { ymd, time } = undated ? { ymd: '', time: '' } : seoulParts(r.due_at!);
  const notice = r.notice_items?.notices ?? null;
  const confidence = notice?.confidence == null ? 1 : Number(notice.confidence);
  const tag = notice?.previous_due_at ? '변경' : confidence < 0.6 ? '확인 필요' : '일반';
  const reported = REASONS.find((x) => x === r.response);
  const itemKind = lmsKind(r);
  const minutes =
    itemKind === 'video' && r.duration_sec && r.duration_sec > 0
      ? Math.round(r.duration_sec / 60)
      : 0;
  const opensAt = itemKind !== 'video' && itemKind && r.opens_at ? r.opens_at : null;
  const submitted = r.status === DONE_STATUS || r.submitted === true;
  return {
    id: r.id,
    title: r.title,
    ...(r.course ? { course: r.course } : {}),
    ymd,
    time,
    ...(r.due_time_unknown === true ? { timeUnknown: true } : {}),
    source: SOURCES[r.kind ?? ''] ?? '학과',
    tag,
    todo: r.notice_items?.todo ?? r.title,
    ...(itemKind ? { itemKind } : {}),
    ...(opensAt ? { opensAt } : {}),
    ...(minutes > 0 ? { minutes } : {}),
    why: r.reason ?? '',
    originalUrl: notice?.raw_documents?.url ?? safeHttps(r.lms_url),
    confidence,
    ...(r.notice_items?.evidence ? { quote: r.notice_items.evidence } : {}),
    ...(notice?.previous_due_at ? { previous: seoulParts(notice.previous_due_at).ymd } : {}),
    ...(reported ? { reported } : {}),
    ...(r.summary_title ? { summaryTitle: r.summary_title } : {}),
    ...(r.summary_what ? { summaryWhat: r.summary_what } : {}),
    ...(r.summary_where ? { summaryWhere: r.summary_where } : {}),
    ...(trimmed(r.summary_scope) ? { summaryScope: trimmed(r.summary_scope) } : {}),
    ...(trimmed(r.summary_bring) ? { summaryBring: trimmed(r.summary_bring) } : {}),
    ...(submitted ? { submitted: true } : {}),
    ...(r.submitted_at ? { submittedAt: r.submitted_at } : {}),
    ...(undated ? { undated: true } : {}),
  };
}

/** 비밀번호처럼 보이는 말은 보내지 않는다. 메시지에 말 내용을 싣지 않는다 */
export class SecretBlockedError extends Error {
  constructor() {
    super('secret blocked');
  }
}

export class SupabaseProvider implements DataProvider {
  private readonly doFetch: typeof fetch;
  /** 새 select가 400이면(049·046 미적용 서버) 한 단계씩 물러나고 그 단계를 기억한다. */
  private itemSelectStep = 0;

  constructor(private readonly deps: SupabaseDeps) {
    this.doFetch = deps.fetch ?? ((...a) => fetch(...a));
  }

  private async selectItems(query: string): Promise<ItemRow[]> {
    for (;;) {
      const step = this.itemSelectStep;
      try {
        return ((await this.call(`user_items?select=${ITEM_SELECT_STEPS[step]}&${query}`)) ??
          []) as ItemRow[];
      } catch (err) {
        if (
          !(err instanceof HttpError && err.status === 400) ||
          step >= ITEM_SELECT_STEPS.length - 1
        ) {
          throw err;
        }
        this.itemSelectStep = Math.max(this.itemSelectStep, step + 1);
      }
    }
  }

  private async call(
    path: string,
    init: { method?: string; body?: unknown; prefer?: string } = {},
  ) {
    const token = (await this.deps.getToken()) ?? this.deps.anonKey;
    const res = await this.doFetch(`${this.deps.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        apikey: this.deps.anonKey,
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        ...(init.prefer ? { prefer: init.prefer } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (!res.ok) throw new HttpError(res.status, `supabase ${res.status}: ${path.split('?')[0]}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /** Storage REST 호출(학생 토큰). */
  private async storage(path: string, body: unknown, extra: Record<string, string> = {}) {
    const token = (await this.deps.getToken()) ?? this.deps.anonKey;
    const res = await this.doFetch(`${this.deps.url}/storage/v1/${path}`, {
      method: 'POST',
      headers: {
        apikey: this.deps.anonKey,
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        ...extra,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new HttpError(res.status, `storage ${res.status}: ${path.split('/')[1]}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  now(): Date {
    return new Date();
  }

  async getProfile(): Promise<Profile> {
    const rows = (await this.call('profiles?select=department,grade,demo&limit=1')) as
      { department: string | null; grade: number | null; demo: boolean | null }[] | null;
    // profiles에는 이름 열이 없다.
    return {
      name: '',
      department: rows?.[0]?.department ?? null,
      grade: rows?.[0]?.grade ?? null,
      demo: rows?.[0]?.demo === true,
    };
  }

  /** profiles own 정책(001)으로 내 행만 바뀐다. demo 열은 보내지 않는다(026 트리거가 막는다). */
  async saveProfile(v: { department?: string; grade?: number }): Promise<void> {
    const uid = await this.userId();
    await this.call(`profiles?id=eq.${encodeURIComponent(uid)}`, { method: 'PATCH', body: v });
  }

  async startDemo(): Promise<void> {
    await this.rpc('start_demo');
  }

  async requestAccountDeletion(appleCode: string): Promise<void> {
    await this.rpc('request_account_deletion', { p_apple_code: appleCode });
  }

  async serviceStatus(): Promise<ServiceStatus> {
    const r = (await this.rpc('service_status')) as { online?: unknown; paused?: unknown } | null;
    if (typeof r?.online !== 'boolean' || typeof r.paused !== 'boolean') {
      throw new Error('service_status: unexpected shape');
    }
    return { online: r.online, paused: r.paused };
  }

  /**
   * 이번 주(서울 월요일 0시부터, 기기 시간대 무관) 내 사용량. student_usage_daily는 필요한 열만 읽고(last_error 등은 읽지 않는다)
   * 그 주 행 전부를 합친다(학생은 주 한 행, 주인 계정은 일별 행). 웹 작업 수는 그 표의 tasks 열이 아니라
   * tasks 표의 kind=agent·그 월요일 00:00(+09:00) 이후 행 수다. 둘 다 RLS로 내 행만 보인다. 실패하면 null.
   */
  async getUsageWeek(): Promise<UsageWeek | null> {
    const monday = weekStart(this.now());
    const from = new Date(`${monday}T00:00:00+09:00`).toISOString();
    try {
      const [rows, tasks] = await Promise.all([
        this.call(
          `student_usage_daily?select=anthropic_usd,kernel_usd,stt_usd,notes_usd,stt_seconds&day=gte.${monday}`,
        ),
        this.call(`tasks?select=id&kind=eq.agent&created_at=gte.${from}`),
      ]);
      if (!Array.isArray(rows) || !Array.isArray(tasks)) return null;
      const sum = (k: string) =>
        rows.reduce((a: number, r) => a + Number((r as Record<string, unknown>)?.[k] ?? 0), 0);
      const aiUsd = sum('anthropic_usd');
      const kernelUsd = sum('kernel_usd');
      const sttUsd = sum('stt_usd');
      const notesUsd = sum('notes_usd');
      return {
        totalUsd: aiUsd + kernelUsd + sttUsd + notesUsd,
        aiUsd,
        kernelUsd,
        sttUsd,
        notesUsd,
        sttSeconds: sum('stt_seconds'),
        webTasks: tasks.length,
      };
    } catch {
      return null;
    }
  }

  async getWeek(start: string = weekStart(new Date())): Promise<WeekView> {
    const from = new Date(`${start}T00:00:00+09:00`);
    const to = new Date(from.getTime() + 7 * DAY);
    const rows = await this.selectItems(
      `due_at=gte.${from.toISOString()}&due_at=lt.${to.toISOString()}&order=due_at`,
    );
    const items = rows
      .filter(
        (r) => r.status !== DONE_STATUS && r.status !== DISCARDED_STATUS && r.submitted !== true,
      )
      .map(toDeadline)
      .filter((d) => !d.reported);
    return {
      start,
      deadlines: items.filter((d) => d.tag !== '변경' && d.tag !== '확인 필요'),
      changes: items.filter((d) => d.tag === '변경'),
      needsCheck: items.filter((d) => d.tag === '확인 필요'),
    };
  }

  /** 그 주 리마인더 회차 목록(018_routines.sql own_read RLS). routines·routine_runs에서 필요한 열만 읽어 펼친다. */
  async getWeekReminders(start: string = weekStart(this.now())): Promise<WeekReminder[]> {
    const from = new Date(`${start}T00:00:00+09:00`);
    const to = new Date(from.getTime() + 7 * DAY);
    const fromIso = from.toISOString();
    const toIso = to.toISOString();
    const [routines, runs] = await Promise.all([
      this.call(
        'routines?select=id,seq,title,status,trigger_type,run_at,rrule,dtstart_local,until_at&status=in.(active,completed)',
      ),
      this.call(
        `routine_runs?select=routine_id,occurrence_key,scheduled_for,status&scheduled_for=gte.${fromIso}&scheduled_for=lt.${toIso}`,
      ),
    ]);
    return expandWeekReminders(
      (routines ?? []) as ReminderRoutineRow[],
      (runs ?? []) as ReminderRunRow[],
      fromIso,
      toIso,
      this.now().toISOString(),
    );
  }

  async getSchedule(fromYmd: string, toYmd: string): Promise<DeadlineItem[]> {
    const bounds = seoulRangeBounds(fromYmd, toYmd);
    if (!bounds) return [];
    const rows = await this.selectItems(
      `due_at=gte.${bounds.fromIso}&due_at=lt.${bounds.toExclusiveIso}&status=neq.${encodeURIComponent(DISCARDED_STATUS)}&order=due_at`,
    );
    return rows
      .filter((r) => r.status !== DISCARDED_STATUS && r.due_at != null && r.due_at !== '')
      .map(toDeadline)
      .filter((d) => !d.reported);
  }

  async getOverdue(): Promise<OverdueSummary> {
    const now = this.now();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    const semStartIso = new Date(`${semesterStart(now)}T00:00:00+09:00`).toISOString();
    const semStartMs = Date.parse(semStartIso);
    const rows = await this.selectItems(
      `due_at=gte.${semStartIso}&due_at=lt.${nowIso}&item_type=in.(assignment,discussion)&submitted=eq.false&status=not.in.(${encodeURIComponent(DONE_STATUS)},${encodeURIComponent(DISCARDED_STATUS)})&response=is.null&order=due_at.desc`,
    );
    const filtered = rows
      .filter((r) => {
        if (r.status === DONE_STATUS || r.status === DISCARDED_STATUS) return false;
        if (r.submitted === true) return false;
        if (r.item_type !== 'assignment' && r.item_type !== 'discussion') return false;
        if (!r.due_at) return false;
        const dueMs = Date.parse(r.due_at);
        return !Number.isNaN(dueMs) && dueMs >= semStartMs && dueMs < nowMs;
      })
      .sort((a, b) => Date.parse(b.due_at!) - Date.parse(a.due_at!))
      .map(toDeadline)
      .filter((d) => !d.reported);
    return { items: filtered.slice(0, OVERDUE_LIMIT), total: filtered.length };
  }

  async getUndated(): Promise<DeadlineItem[]> {
    const rows = await this.selectItems(
      `due_at=is.null&item_type=in.(assignment,discussion)&submitted=eq.false&status=not.in.(${encodeURIComponent(DONE_STATUS)},${encodeURIComponent(DISCARDED_STATUS)})&response=is.null&order=title`,
    );
    return rows
      .filter((r) => {
        if (r.due_at != null && r.due_at !== '') return false;
        if (r.status === DONE_STATUS || r.status === DISCARDED_STATUS) return false;
        if (r.submitted === true) return false;
        return r.item_type === 'assignment' || r.item_type === 'discussion';
      })
      .map(toDeadline)
      .filter((d) => !d.reported)
      .sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  }

  getScheduleReminders(fromYmd: string, toYmd: string): Promise<WeekReminder[]> {
    return collectScheduleReminders(fromYmd, toYmd, (monday) => this.getWeekReminders(monday));
  }

  async getDeadline(id: string): Promise<DeadlineItem | null> {
    const rows = await this.selectItems(`id=eq.${encodeURIComponent(id)}`);
    return rows[0] ? toDeadline(rows[0]) : null;
  }

  private async setResponse(id: string, response: string | null): Promise<void> {
    await this.call(`user_items?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { response },
    });
  }

  reportNotApplicable(id: string, reason: ReportReason): Promise<void> {
    return this.setResponse(id, reason);
  }

  undoReport(id: string): Promise<void> {
    return this.setResponse(id, null);
  }

  /** task_steps 새 행을 받는다. 돌려주는 함수가 구독 해제다. */
  watchTaskSteps(taskId: string, onStep: (s: TaskStep) => void, onClose?: () => void): () => void {
    return subscribeTaskSteps(
      {
        url: this.deps.url,
        anonKey: this.deps.anonKey,
        getToken: this.deps.getToken,
        openSocket: this.deps.openSocket,
        onClose,
      },
      taskId,
      onStep,
    );
  }

  /**
   * 승인 응답. 이미 결정된 건은 건드리지 않는다. 처리됐으면 true.
   * 워커 러너는 작업이 running으로 돌아와야 이어 가므로, 승인 행을 먼저 쓰고 작업을 되돌린다.
   */
  async respondApproval(
    id: string,
    decision: ApprovalDecision,
    scope: ApprovalScope = 'once',
  ): Promise<boolean> {
    const rows = (await this.call(`approvals?id=eq.${encodeURIComponent(id)}&status=eq.pending`, {
      method: 'PATCH',
      prefer: 'return=representation',
      body: {
        status: decision,
        scope: decision === 'approved' ? scope : null,
        decided_at: new Date().toISOString(),
      },
    })) as { task_id: string | null }[];
    const taskId = rows[0]?.task_id;
    if (taskId) {
      await this.call(`tasks?id=eq.${encodeURIComponent(taskId)}&status=eq.waiting_approval`, {
        method: 'PATCH',
        body: { status: 'running' },
      });
    }
    return rows.length > 0;
  }

  /**
   * 채팅 OTP 카드가 받은 인증번호를 대기 중인 카드 행에만 쓴다. 워커가 읽자마자 지우고, 이 앱은
   * 값을 어디에도 남기지 않는다(메시지, 로그, 상태 없음). 처리됐으면 true.
   */
  async submitOtp(id: string, code: string): Promise<boolean> {
    const rows = (await this.call(
      `approvals?id=eq.${encodeURIComponent(id)}&action=eq.otp&status=eq.pending`,
      { method: 'PATCH', prefer: 'return=representation', body: { evidence: { code } } },
    )) as unknown[];
    return rows.length > 0;
  }

  /** 진행 중인 작업을 멈춘다. 이미 끝난 작업은 건드리지 않는다. */
  async cancelTask(id: string): Promise<void> {
    await this.call(
      `tasks?id=eq.${encodeURIComponent(id)}&status=in.(queued,running,waiting_approval,waiting_human)`,
      { method: 'PATCH', body: { status: 'cancelled' } },
    );
  }

  handoffTakeOver(taskId: string): Promise<boolean> {
    return this.handoffRpc('handoff_take_over', taskId);
  }

  handoffTouch(taskId: string): Promise<boolean> {
    return this.handoffRpc('handoff_touch', taskId);
  }

  handoffFinish(taskId: string): Promise<boolean> {
    return this.handoffRpc('handoff_finish', taskId);
  }

  /** 넘겨받기 돌려받기 RPC(040). 모양이 다른 id는 요청 없이, 오류는 던지지 않고 false. 오류 내용은 남기지 않는다. */
  private async handoffRpc(name: string, taskId: string): Promise<boolean> {
    if (!/^[\w-]+$/.test(taskId)) return false;
    try {
      return (await this.rpc(name, { p_task_id: taskId })) === true;
    } catch {
      return false;
    }
  }

  private async userId(): Promise<string> {
    const token = await this.deps.getToken();
    try {
      const sub = JSON.parse(
        atob((token ?? '').split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')),
      ).sub;
      if (typeof sub === 'string' && sub) return sub;
    } catch {
      // 아래에서 던진다
    }
    throw new Error('로그인 세션이 없다');
  }

  /** 대화 화면의 첫 상태. 재연결 때도 이걸로 놓친 행을 다시 읽는다. */
  async loadChat(): Promise<ChatSnapshot> {
    const [messages, tasks, approvals, orders, state, workSteps] = await Promise.all([
      this.call(
        'messages?select=id,direction,body,card,card_ref,created_at,read_at&order=created_at.desc&limit=50',
      ),
      this.call(
        'tasks?select=id,goal,status,created_at,finished_at,stage,block&order=created_at.desc&limit=20',
      ),
      // 카드 줄에 쓰는 evidence 조각만 json 경로로 읽는다(D-243). 화면 캡처 id·identity·grants는 안 읽는다.
      // 넘겨받기 행의 phase·deadline_at은 손댈 화면이 살아 있는지 가르는 데 쓴다(D-262)
      // fields는 배열이라 PostgREST가 원소 안을 고르지 못해 칸마다 해시가 같이 오고, 앱은 쓰지 않고 버린다
      // created_at(051)는 카드 자리를 정한다. 열이 아직 없는 DB면 그 열 없이 한 번 더 읽는다(D-641)
      this.call(
        `approvals?select=${PENDING_APPROVAL_COLUMNS_WITH_CREATED}&status=eq.pending`,
      ).catch(() => this.call(`approvals?select=${PENDING_APPROVAL_COLUMNS}&status=eq.pending`)),
      // 지시 허가로 카드 없이 실행한 기록(036, 결정 10). 열이 없는 DB면 비운다(대기 승인은 그대로)
      this.call(
        'approvals?select=id,task_id,tier,action,summary,status,basis,decided_at,order:evidence->order&basis=eq.order&order=decided_at.desc&limit=50',
      ).catch(() => []),
      this.call('conversation_state?select=typing_until&limit=1'),
      // 발걸음 읽기는 실패해도 빈 목록이라 나머지 결과에 영향이 없다(D-538)
      this.loadWorkSteps(),
    ]);
    return {
      messages: (messages as ChatSnapshot['messages']).reverse(),
      tasks: (tasks as ChatSnapshot['tasks']).reverse(),
      approvals: [
        ...(approvals as ChatSnapshot['approvals']),
        ...((orders ?? []) as ChatSnapshot['approvals']),
      ],
      typingUntil: (state as { typing_until: string | null }[] | null)?.[0]?.typing_until ?? null,
      workSteps,
    };
  }

  /**
   * 일 하나의 발걸음(D-537). 내 행만 오는 것은 RLS 몫이라 user_id 조건을 만들지 않는다.
   * 표가 없는 DB(404)·네트워크·형식 오류는 던지지 않고 빈 목록이다. 읽기를 통과한 행만 돌려준다.
   */
  async loadWorkSteps(opts: { limit?: number } = {}): Promise<WorkStepRow[]> {
    const n = opts.limit;
    const limit = typeof n === 'number' && Number.isInteger(n) && n >= 1 ? Math.min(n, 500) : 100;
    try {
      const rows = await this.call(
        `work_steps?select=${WORK_STEP_SELECT}&order=at.desc,step_no.desc&limit=${limit}`,
      );
      if (!Array.isArray(rows)) return [];
      return rows.map(toWorkStep).filter((r): r is WorkStepRow => r !== null);
    } catch {
      return [];
    }
  }

  /** messages/tasks/approvals/conversation_state/work_steps 변경을 받는다. 돌려주는 함수가 구독 해제다. */
  watchChat(
    onChange: (c: TableChange & { table: ChatTable }) => void,
    onOpen?: () => void,
    onClose?: () => void,
  ): () => void {
    return subscribeTables(
      {
        url: this.deps.url,
        anonKey: this.deps.anonKey,
        getToken: this.deps.getToken,
        openSocket: this.deps.openSocket,
        onOpen,
        onClose,
      },
      ['messages', 'tasks', 'approvals', 'conversation_state', 'work_steps'],
      (c) => onChange(c as TableChange & { table: ChatTable }),
    );
  }

  /**
   * 학생 말을 'in' 메시지로 쓴다(워커 messages.direction은 in/out). 파일이 있으면 작업을 만들어
   * Storage task-files에 올리고 task_files 행을 남긴다. 이 작업은 러너가 바로 집으므로 수신 루프가
   * 같은 말로 작업을 하나 더 만들지 않게 메시지 body는 비우고 말은 card에 둔다.
   * 실행 에이전트는 목표 글만 받으므로 첨부 파일 id를 목표에 적는다.
   */
  async sendMessage(text: string, files: ChatFile[] = []): Promise<void> {
    // 워커 러너가 goal에 거는 검사와 같다. 평문이 DB로 가기 전에 막는다(서버도 한 번 더 막는다)
    if (looksLikeSecret([text, ...files.map((f) => f.name)].join('\n'))) {
      throw new SecretBlockedError();
    }
    const userId = await this.userId();
    if (files.length === 0) {
      await this.call('messages', {
        method: 'POST',
        body: { user_id: userId, direction: 'in', body: text },
      });
      return;
    }
    const ids = files.map(() => crypto.randomUUID());
    const goal = [
      text,
      ...files.map((f, i) => `[첨부 파일 id=${ids[i]} 이름=${f.name}]`),
      '첨부 파일은 upload_file 도구에 이 id와 페이지의 파일 입력 칸 ref를 넘겨 올리세요.',
    ].join('\n');
    const [task] = (await this.call('tasks', {
      method: 'POST',
      prefer: 'return=representation',
      body: { user_id: userId, kind: 'agent', goal, status: 'queued' },
    })) as { id: string }[];
    for (const [i, f] of files.entries()) await this.attach(userId, task!.id, ids[i]!, f);
    await this.call('messages', {
      method: 'POST',
      body: { user_id: userId, direction: 'in', body: null, card: { task_id: task!.id, text } },
    });
  }

  /**
   * 대화 안 학교 계정 연결 카드의 결과 행(D-318). body는 고정 글, card는 결과 모양, 열은 앱이 쓸 수 있는 것만.
   * 값(아이디·비밀번호·주소)은 인자에 없다. 카드 id가 uuid가 아니거나 site가 목록 밖이면 쓰기 전에 던진다.
   * site는 saved 고정 글만 고른다(D-609, 생략 = 한양대). card 모양은 사이트와 상관없이 그대로다.
   */
  async sendLoginResult(
    cardId: string,
    result: SchoolLoginResult,
    site: SchoolLoginCardSite = 'hanyang',
  ): Promise<void> {
    const card = schoolLoginResultCardSchema.parse({
      type: 'school_login_result',
      card_id: cardId,
      result,
    });
    const body = schoolLoginResultBody(result, schoolLoginCardSiteSchema.parse(site));
    const userId = await this.userId();
    await this.call('messages', {
      method: 'POST',
      body: {
        user_id: userId,
        direction: 'in',
        body,
        card,
        card_ref: schoolLoginResultRef(cardId),
      },
    });
  }

  /**
   * 학생이 부른 계정 연결 카드 행(D-624). sendLoginResult와 같은 insert에 id(새 uuid)를 더하고 direction은 out이다.
   * 카드가 스키마·by student를 못 지키거나 body가 그 사이트의 고정 글이 아니면(주소가 섞이면) 쓰기 전에 던진다.
   * 행은 realtime으로 돌아와 카드로 그려진다(새 구독 없음). 오류는 상태 코드만(call의 HttpError).
   */
  async postAccountLoginCard(card: SchoolLoginCard, body: string): Promise<void> {
    const parsed = schoolLoginCardSchema.parse(card);
    if (parsed.by !== 'student') throw new Error('login_card_not_student');
    if (body !== schoolLoginCardBody(parsed.site)) throw new Error('login_card_body_invalid');
    const userId = await this.userId();
    await this.call('messages', {
      method: 'POST',
      body: {
        id: crypto.randomUUID(),
        user_id: userId,
        direction: 'out',
        body,
        card: parsed,
        card_ref: schoolLoginCardRef(parsed.card_id),
      },
    });
  }

  private async attach(userId: string, taskId: string, fileId: string, f: ChatFile): Promise<void> {
    const safe = f.name.replace(/[^\p{L}\p{N}._-]/gu, '_');
    const path = `${userId}/${taskId}/${fileId}-${safe}`;
    const token = (await this.deps.getToken()) ?? this.deps.anonKey;
    const res = await this.doFetch(`${this.deps.url}/storage/v1/object/task-files/${path}`, {
      method: 'POST',
      headers: {
        apikey: this.deps.anonKey,
        authorization: `Bearer ${token}`,
        'content-type': f.mimeType ?? 'application/octet-stream',
      },
      body: f.bytes as unknown as BodyInit,
    });
    if (!res.ok) throw new Error(`storage ${res.status}: task-files`);
    const digest = await (this.deps.sha256 ?? defaultSha256)(f.bytes);
    await this.call('task_files', {
      method: 'POST',
      body: {
        id: fileId,
        task_id: taskId,
        user_id: userId,
        path,
        name: f.name,
        origin: 'attached',
        sha256: digest,
      },
    });
  }

  private async rpc(name: string, args: Record<string, unknown> = {}): Promise<unknown> {
    return this.call(`rpc/${name}`, { method: 'POST', body: args });
  }

  /**
   * 마지막 동기화 시각. user_items의 최신 생성 시각과 sources.last_fetched_at 중 늦은 쪽.
   * 둘 다 읽는 행이 없으면 null.
   */
  async getLastSync(): Promise<string | null> {
    const [items, sources] = await Promise.all([
      this.call('user_items?select=created_at&order=created_at.desc&limit=1'),
      this.call(
        'sources?select=last_fetched_at&last_fetched_at=not.is.null&order=last_fetched_at.desc&limit=1',
      ),
    ]);
    return latestIso([
      (items as { created_at: string }[] | null)?.[0]?.created_at,
      (sources as { last_fetched_at: string }[] | null)?.[0]?.last_fetched_at,
    ]);
  }

  /** 철회한 행(revoked_at 있음)은 동의 없음으로 본다. */
  async getAiConsent(): Promise<AiConsent | null> {
    const rows = (await this.call('ai_consents?select=version,consented_at,revoked_at&limit=1')) as
      { version: string; consented_at: string; revoked_at: string | null }[] | null;
    const r = rows?.[0];
    return r && !r.revoked_at ? { version: r.version, consentedAt: r.consented_at } : null;
  }

  /** 시각은 서버가 정한다(012 set_ai_consent). 동의 없는 작업·메시지는 서버 RLS도 거부한다. */
  async setAiConsent(version: string | null): Promise<AiConsent | null> {
    await this.rpc('set_ai_consent', { p_version: version });
    return this.getAiConsent();
  }

  /** 기억 화면(D-58). memories는 RLS가 보이는 상태만 주고, 설정 표시 값은 profiles에서 읽는다. */
  async getMemories(): Promise<MemoryOverview> {
    const [rows, prof] = await Promise.all([
      this.call(
        'memories?select=seq,kind,body,scope,source,created_at,evidence_quote,origin,created_by&order=created_at.desc&limit=500',
      ),
      this.call('profiles?select=deadline_line,reply_tone&limit=1'),
    ]);
    const items = (
      (rows ?? []) as {
        seq: number;
        kind: string;
        body: string;
        scope: string;
        source: string;
        created_at: string;
        evidence_quote: string | null;
        origin?: string | null;
        created_by?: string | null;
      }[]
    )
      .filter((r) => (MEMORY_KINDS as string[]).includes(r.kind))
      .map((r) => ({
        seq: r.seq,
        kind: r.kind as MemoryItem['kind'],
        body: r.body,
        scope: r.scope,
        source: r.source,
        createdAt: r.created_at,
        evidenceQuote: r.evidence_quote,
        origin: (MEMORY_ORIGINS as string[]).includes(r.origin ?? '')
          ? (r.origin as MemoryOrigin)
          : undefined,
        createdBy: r.created_by ?? undefined,
      }));
    const p = (prof as { deadline_line: string | null; reply_tone: string }[] | null)?.[0];
    return {
      items,
      settings: {
        deadlineLine: p?.deadline_line ?? null,
        replyTone: p?.reply_tone === 'banmal' ? 'banmal' : 'haeyo',
      },
    };
  }

  /** 승인 카드 없이 바로(Q-27). 없거나 남의 번호면 서버가 실패시킨다. */
  async deleteMemory(seq: number): Promise<void> {
    await this.rpc('memory_user_delete', { p_seq: seq });
  }

  /** 지운 지 24시간 안일 때만. 같은 slot의 새 기억이 있으면 서버가 실패시킨다. */
  async restoreMemory(seq: number): Promise<void> {
    await this.rpc('memory_user_restore', { p_seq: seq });
  }

  async deleteAllMemories(): Promise<void> {
    await this.rpc('memory_user_delete_all', { p_confirm: '기억 모두 지우기' });
  }

  /** 루틴 화면(D-60). RLS가 내 행만 주고, 지운 것·끝난 것·멈춘 것은 거르고 켜짐·꺼짐만 읽는다. */
  async getRoutines(): Promise<RoutineItem[]> {
    const rows = (await this.call(
      'routines?select=seq,title,trigger_type,run_at,rrule,dtstart_local,event_offset,event_filter,action,status,next_run_at&status=in.(active,paused)&order=seq.desc&limit=50',
    )) as (Omit<RoutineItem, 'nextRunAt'> & { next_run_at: string | null })[] | null;
    return (rows ?? []).map(({ next_run_at, dtstart_local, ...r }) => ({
      ...r,
      // timestamp 칸은 초가 붙어 온다('2026-11-09T09:00:00'). 템플릿은 분까지만 받는다.
      dtstart_local: dtstart_local ? dtstart_local.slice(0, 16) : null,
      nextRunAt: next_run_at,
    }));
  }

  /** 승인 카드 없이 바로(Q-27). 없거나 남의 번호·24시간 지난 되돌리기·켜짐 10개 초과면 서버가 실패시킨다. */
  async setRoutineStatus(seq: number, status: RoutineSet): Promise<void> {
    await this.rpc('routine_user_set_status', { p_seq: seq, p_status: status });
  }

  /** 위임 끊기(M4-14). itemId를 생략하면 모든 항목이다. */
  async revokeGrants(itemId?: string): Promise<void> {
    if (itemId) await this.rpc('revoke_vault_item', { p_item_id: itemId });
    else await this.rpc('revoke_vault_all');
  }

  // --- 수업 정리(030_lecture_notes.sql 계약: lecture_items·lecture_notes는 읽기만, 결정은 lecture_item_decide) ---

  async getLectureItems(recordingId: string): Promise<LectureItem[]> {
    const rows = (await this.call(
      `lecture_items?select=${LECTURE_ITEM_SELECT}&recording_id=eq.${encodeURIComponent(recordingId)}&order=start_ms`,
    )) as LectureItemRow[] | null;
    return (rows ?? []).map(toLectureItem).filter((i): i is LectureItem => i !== null);
  }

  async getLectureNotes(recordingId: string): Promise<LectureNotes | null> {
    const rows = (await this.call(
      `lecture_notes?select=${LECTURE_NOTES_SELECT}&recording_id=eq.${encodeURIComponent(recordingId)}`,
    )) as LectureNotesRow[] | null;
    return rows?.[0] ? toLectureNotes(rows[0]) : null;
  }

  /** 서버가 상태·날짜가 맞지 않으면 거부한다(55000·22023·P0002). 호출자는 던져진 오류를 한 줄로 보인다. */
  async decideLectureItem(id: string, decision: LectureDecision, date?: string): Promise<void> {
    await this.rpc('lecture_item_decide', { p_id: id, p_decision: decision, p_date: date ?? null });
  }

  // --- 수업 녹음(029_recordings.sql 계약) ---

  async getCourses(): Promise<string[]> {
    const [enr, items] = await Promise.all([
      this.call('enrollments?select=course_name&limit=200'),
      this.call('user_items?select=course&course=not.is.null&limit=1000'),
    ]);
    const names = [
      ...((enr ?? []) as { course_name: string | null }[]).map((r) => r.course_name),
      ...((items ?? []) as { course: string | null }[]).map((r) => r.course),
    ]
      .map((n) => (n ?? '').trim())
      .filter((n) => n.length > 0 && n.length <= 200);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'ko'));
  }

  /** 정의자 RPC. 이미 있는 id는 서버가 23505 → 409로 돌려준다. */
  async createRecording(r: RecordingCreate): Promise<void> {
    await this.rpc('recording_create', {
      p_id: r.id,
      p_started_at: r.startedAt,
      p_ended_at: r.endedAt,
      p_course_name: r.courseName,
      p_sample_rate: r.sampleRate,
      p_bitrate: r.bitrate,
      p_takes: r.takes,
      p_parts: r.parts,
      p_marks: r.marks,
      p_events: r.events,
      p_consent_version: r.consentVersion,
      p_consented_at: r.consentedAt,
    });
  }

  /**
   * storage-js createSignedUploadUrl과 같은 꼴: POST /object/upload/sign/{bucket}/{path}(x-upsert는 토큰에 실린다)이
   * {url: '/object/upload/sign/...?token=…'}을 돌려준다. 서명은 2시간 유효하다. 다시 올리기(upload_mismatch)는
   * 같은 이름을 덮어써야 해서 늘 upsert로 받는다(정책은 recordings_update).
   */
  async signRecordingUploads(
    id: string,
    parts: { take: number; seq: number }[],
  ): Promise<SignedPart[]> {
    const uid = await this.userId();
    return Promise.all(
      parts.map(async ({ take, seq }) => {
        const r = (await this.storage(
          `object/upload/sign/recordings/${uid}/${id}/${take}-${seq}.aac`,
          {},
          { 'x-upsert': 'true' },
        )) as { url?: unknown } | null;
        const rel = typeof r?.url === 'string' ? r.url : '';
        if (!/[?&]token=[^&]+/.test(rel)) throw new Error('storage: 서명 token이 없다');
        return {
          take,
          seq,
          url: `${this.deps.url}/storage/v1${rel.startsWith('/') ? '' : '/'}${rel}`,
          headers: { apikey: this.deps.anonKey, 'content-type': 'audio/aac' },
        };
      }),
    );
  }

  async listRecordingParts(id: string): Promise<StoredPart[]> {
    const uid = await this.userId();
    const rows = (await this.storage('object/list/recordings', {
      prefix: `${uid}/${id}`,
      limit: 1000,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    })) as { name: string; id: string | null; metadata: { size?: number } | null }[] | null;
    // 폴더(raw/)는 id가 null인 가짜 항목이다
    return (rows ?? [])
      .filter((o) => o.id !== null && typeof o.metadata?.size === 'number')
      .map((o) => ({ name: o.name, size: o.metadata!.size! }));
  }

  async getRecordings(q: { ids?: string[]; limit?: number }): Promise<RecordingRow[]> {
    const filter = q.ids
      ? `&id=in.(${q.ids.map(encodeURIComponent).join(',')})`
      : `&order=started_at.desc&limit=${q.limit ?? 3}`;
    if (q.ids && q.ids.length === 0) return [];
    const rows = (await this.call(
      `recordings?select=id,course_name,started_at,ended_at,status,progress,error_code${filter}`,
    )) as
      | {
          id: string;
          course_name: string | null;
          started_at: string;
          ended_at: string | null;
          status: RecordingStatus;
          progress: number;
          error_code: string | null;
        }[]
      | null;
    return (rows ?? []).map((r) => ({
      id: r.id,
      courseName: r.course_name,
      startedAt: r.started_at,
      endedAt: r.ended_at,
      status: r.status,
      progress: r.progress,
      errorCode: r.error_code,
    }));
  }

  async restartRecordingUpload(id: string): Promise<boolean> {
    return (await this.rpc('recording_upload_restart', { p_id: id })) === true;
  }

  async setRecordingCourse(id: string, course: string | null): Promise<boolean> {
    return (await this.rpc('recording_set_course', { p_id: id, p_course_name: course })) === true;
  }

  /** 모두 삭제(M4-14). 범위는 docs/DECISIONS.md "데이터 삭제". */
  async deleteAllData(): Promise<void> {
    await this.rpc('delete_my_data');
  }
}
