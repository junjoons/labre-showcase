import { weekStart } from '../../../../../packages/shared/src/date/seoul';
import type {
  DataProvider,
  DeadlineItem,
  DeadlineSource,
  OralDecision,
  OralNotice,
  Profile,
  ReportReason,
  WeekView,
} from '../types';
import type { ChatFile, ChatSnapshot, ChatTable } from './chatTypes';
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

export type ApprovalDecision = 'approved' | 'rejected';
export type ApprovalScope = 'once' | 'task' | 'until' | 'always';

const REASONS: ReportReason[] = ['not-target', 'done', 'wrong-date', 'other'];
const SOURCES: Record<string, DeadlineSource> = {
  lms: 'LMS',
  academic: '학사',
  dept: '학과',
  college: '공과대학',
  council: '학생회',
  oral: '구두',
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

const ITEM_SELECT =
  'id,title,course,kind,due_at,reason,response,notice_items(todo,evidence,notices(previous_due_at,confidence,raw_documents(url)))';

export function toDeadline(r: ItemRow): DeadlineItem {
  const { ymd, time } = seoulParts(r.due_at ?? '1970-01-01T00:00:00Z');
  const notice = r.notice_items?.notices ?? null;
  const confidence = notice?.confidence == null ? 1 : Number(notice.confidence);
  const tag = notice?.previous_due_at ? '변경' : confidence < 0.6 ? '확인 필요' : '일반';
  const reported = REASONS.find((x) => x === r.response);
  return {
    id: r.id,
    title: r.title,
    ...(r.course ? { course: r.course } : {}),
    ymd,
    time,
    source: SOURCES[r.kind ?? ''] ?? '학과',
    tag,
    todo: r.notice_items?.todo ?? r.title,
    why: r.reason ?? '',
    originalUrl: notice?.raw_documents?.url ?? '',
    confidence,
    ...(r.notice_items?.evidence ? { quote: r.notice_items.evidence } : {}),
    ...(notice?.previous_due_at ? { previous: seoulParts(notice.previous_due_at).ymd } : {}),
    ...(reported ? { reported } : {}),
  };
}

export class SupabaseProvider implements DataProvider {
  private readonly doFetch: typeof fetch;

  constructor(private readonly deps: SupabaseDeps) {
    this.doFetch = deps.fetch ?? ((...a) => fetch(...a));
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
    if (!res.ok) throw new Error(`supabase ${res.status}: ${path.split('?')[0]}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  now(): Date {
    return new Date();
  }

  async getProfile(): Promise<Profile> {
    const rows = (await this.call('profiles?select=department,grade&limit=1')) as
      { department: string | null; grade: number | null }[] | null;
    // profiles에는 이름 열이 없다.
    return { name: '', department: rows?.[0]?.department ?? '', grade: rows?.[0]?.grade ?? 1 };
  }

  async getWeek(start: string = weekStart(new Date())): Promise<WeekView> {
    const from = new Date(`${start}T00:00:00+09:00`);
    const to = new Date(from.getTime() + 7 * DAY);
    const rows = (await this.call(
      `user_items?select=${ITEM_SELECT}&due_at=gte.${from.toISOString()}&due_at=lt.${to.toISOString()}&order=due_at`,
    )) as ItemRow[];
    const items = rows.map(toDeadline).filter((d) => !d.reported);
    return {
      start,
      deadlines: items.filter((d) => d.tag !== '변경' && d.tag !== '확인 필요'),
      changes: items.filter((d) => d.tag === '변경'),
      needsCheck: items.filter((d) => d.tag === '확인 필요'),
    };
  }

  async getDeadline(id: string): Promise<DeadlineItem | null> {
    const rows = (await this.call(
      `user_items?select=${ITEM_SELECT}&id=eq.${encodeURIComponent(id)}`,
    )) as ItemRow[];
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

  // 구두 공지를 담는 표가 아직 스키마에 없다.
  async getOralNotices(): Promise<OralNotice[]> {
    return [];
  }

  async decideOralNotice(_id: string, _decision: OralDecision): Promise<void> {
    throw new Error('구두 공지는 Supabase 제공자에서 아직 지원하지 않는다');
  }

  async undoOralDecision(_id: string): Promise<void> {
    throw new Error('구두 공지는 Supabase 제공자에서 아직 지원하지 않는다');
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

  /** 승인 응답. 이미 결정된 건은 건드리지 않는다. 처리됐으면 true. */
  async respondApproval(
    id: string,
    decision: ApprovalDecision,
    scope: ApprovalScope = 'once',
  ): Promise<boolean> {
    const rows = (await this.call(`approvals?id=eq.${encodeURIComponent(id)}&status=eq.pending`, {
      method: 'PATCH',
      prefer: 'return=representation',
      body: { status: decision, scope, decided_at: new Date().toISOString() },
    })) as unknown[];
    return rows.length > 0;
  }

  /** 진행 중인 작업을 멈춘다. 이미 끝난 작업은 건드리지 않는다. */
  async cancelTask(id: string): Promise<void> {
    await this.call(
      `tasks?id=eq.${encodeURIComponent(id)}&status=in.(queued,running,waiting_approval,waiting_human)`,
      { method: 'PATCH', body: { status: 'cancelled' } },
    );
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
    const [messages, tasks, approvals, steps] = await Promise.all([
      this.call('messages?select=id,direction,body,card,created_at&order=created_at.desc&limit=50'),
      this.call('tasks?select=id,goal,status,created_at&order=created_at.desc&limit=20'),
      this.call('approvals?select=id,task_id,tier,action,summary,status&status=eq.pending'),
      this.call('task_steps?select=id,task_id,action,target,result&order=id.desc&limit=200'),
    ]);
    return {
      messages: (messages as ChatSnapshot['messages']).reverse(),
      tasks: (tasks as ChatSnapshot['tasks']).reverse(),
      approvals: approvals as ChatSnapshot['approvals'],
      steps: (steps as ChatSnapshot['steps']).reverse(),
    };
  }

  /** messages/tasks/approvals/task_steps 변경을 받는다. 돌려주는 함수가 구독 해제다. */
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
      ['messages', 'tasks', 'approvals', 'task_steps'],
      (c) => onChange(c as TableChange & { table: ChatTable }),
    );
  }

  /**
   * 학생 말을 inbound 메시지로 쓴다. 파일이 있으면 작업을 만들어 Storage task-files에 올리고
   * task_files 행을 남긴 뒤 메시지에 작업을 건다.
   */
  async sendMessage(text: string, files: ChatFile[] = []): Promise<void> {
    const userId = await this.userId();
    let card: unknown = null;
    if (files.length > 0) {
      const [task] = (await this.call('tasks', {
        method: 'POST',
        prefer: 'return=representation',
        body: { user_id: userId, kind: 'agent', goal: text, status: 'queued' },
      })) as { id: string }[];
      for (const f of files) await this.attach(userId, task!.id, f);
      card = { task_id: task!.id };
    }
    await this.call('messages', {
      method: 'POST',
      body: { user_id: userId, direction: 'inbound', body: text, card },
    });
  }

  private async attach(userId: string, taskId: string, f: ChatFile): Promise<void> {
    const fileId = crypto.randomUUID();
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

  /** 위임 끊기(M4-14). itemId를 생략하면 모든 항목이다. */
  async revokeGrants(itemId?: string): Promise<void> {
    if (itemId) await this.rpc('revoke_vault_item', { p_item_id: itemId });
    else await this.rpc('revoke_vault_all');
  }

  /** 모두 삭제(M4-14). 범위는 docs/DECISIONS.md "데이터 삭제". */
  async deleteAllData(): Promise<void> {
    await this.rpc('delete_my_data');
  }
}
