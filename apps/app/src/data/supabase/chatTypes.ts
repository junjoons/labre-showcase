import type { WorkStepRow } from './workSteps';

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
  /** 요청 단계(043). 서버가 새 칸을 안 주면 없다: 옛 응답으로 본다 */
  stage?: string | null;
  block?: { reason_code?: string; fact_line?: string; student_needed?: boolean } | null;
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
  /** 승인 행의 생성 시각(051). 없거나 null이면 앱은 작업 생성 시각 바로 뒤에 놓는다(D-641) */
  created_at?: string | null;
  /** Realtime 행은 evidence가 통째로 온다. loadChat은 아래 조각만 같은 이름의 열로 읽는다(D-243) */
  evidence?: unknown;
  kinds?: unknown;
  fields?: unknown;
  changed?: unknown;
  ai_submission?: unknown;
  order?: unknown;
  /** 넘겨받기(tier human) 행의 evidence.phase·deadline_at. 살아 있는 화면인지 앱이 가른다(D-262) */
  phase?: unknown;
  deadline_at?: unknown;
}
export interface ChatSnapshot {
  messages: MessageRow[];
  tasks: TaskRow[];
  approvals: ApprovalRow[];
  /** conversation_state.typing_until. 없거나 지났으면 입력 중이 아니다 */
  typingUntil?: string | null;
  /** 일 하나의 발걸음(D-538). 옛 응답·옛 DB는 칸이 없다 */
  workSteps?: WorkStepRow[];
}

export interface ChatFile {
  name: string;
  bytes: Uint8Array;
  mimeType?: string;
}

export type ChatTable = 'messages' | 'tasks' | 'approvals' | 'conversation_state' | 'work_steps';
