export type ApprovalScope = 'once' | 'task' | 'until' | 'always';

export interface MessageRow {
  id: string;
  direction: string;
  body: string | null;
  card: unknown;
  /** 워커가 붙이는 카드 표시. 결과 보고는 result:<task_id> */
  card_ref?: string | null;
  created_at: string;
  /** 워커가 이 학생 메시지를 집은 시각(D-33). 학생 메시지에만 채워진다 */
  read_at?: string | null;
}
export interface TaskRow {
  id: string;
  goal: string | null;
  status: string;
  created_at: string;
  finished_at?: string | null;
}
export interface ApprovalRow {
  id: string;
  task_id: string | null;
  tier: string;
  action: string;
  summary: string | null;
  status: string;
  /** card(기본) | order: 지시 허가로 카드 없이 실행한 기록(036, 결정 10) */
  basis?: string;
  decided_at?: string | null;
  /** Realtime 행은 evidence가 통째로 온다. loadChat은 아래 조각만 같은 이름의 열로 읽는다(D-243) */
  evidence?: unknown;
  kinds?: unknown;
  fields?: unknown;
  changed?: unknown;
  ai_submission?: unknown;
  order?: unknown;
}
export interface StepRow {
  id: number;
  task_id: string;
  action: string | null;
  target: string | null;
  result: string | null;
  /** 단계 기록의 시각. 이 값만 쓰고 지어내지 않는다 */
  created_at?: string | null;
}

export interface ChatSnapshot {
  messages: MessageRow[];
  tasks: TaskRow[];
  approvals: ApprovalRow[];
  steps: StepRow[];
  /** conversation_state.typing_until. 없거나 지났으면 입력 중이 아니다 */
  typingUntil?: string | null;
}

export interface ChatFile {
  name: string;
  bytes: Uint8Array;
  mimeType?: string;
}

export type ChatTable = 'messages' | 'tasks' | 'approvals' | 'task_steps' | 'conversation_state';
