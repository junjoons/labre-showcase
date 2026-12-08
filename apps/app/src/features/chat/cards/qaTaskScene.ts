// QA 빌드(EXPO_PUBLIC_QA=1) 전용(D-380, D-549). qaChatFixture가 가져다 쓴다: `-qaChatFixture taskLogin|taskStage|taskSlow|taskWaiting|taskBlocked|taskSteps`.
// 돌아가는 점·경과 시간·3칸 막대(D-493)가 있는 단계 카드와 60초 넘은 카드를 탭 없이 캡처한다. 실제 학생 데이터 없음.
import type { ChatSnapshot, TaskRow } from '../../../data/supabase/chatTypes';
import type { WorkStepRow } from '../../../data/supabase/workSteps';

const task = (ageSec: number, stage: string, block: TaskRow['block'] = null): TaskRow => ({
  id: 't1',
  goal: '출결 확인',
  status: 'running',
  created_at: new Date(Date.now() - ageSec * 1000).toISOString(),
  stage,
  block,
});

const snap = (t: TaskRow): ChatSnapshot => ({
  messages: [
    {
      id: 'q1',
      direction: 'in',
      body: '이번 학기 출결 확인해 줘',
      card: null,
      card_ref: null,
      created_at: '2026-03-04T00:58:00Z',
      read_at: '2026-03-04T00:58:02Z',
    },
  ],
  tasks: [t],
  approvals: [],
});

const TASK_STEPS_MSG_ID = '<가림:uuid-13>';
const TASK_STEPS_TASK_ID = '<가림:uuid-14>';
const TASK_STEPS_TURN_ID = '<가림:uuid-15>';

function taskStepsScene(): ChatSnapshot {
  const now = Date.now();
  const ago = (sec: number) => new Date(now - sec * 1000).toISOString();
  const workRef = `m:${TASK_STEPS_MSG_ID}`;
  const step = (
    id: number,
    secAgo: number,
    kind: WorkStepRow['kind'],
    label: string,
    extra: Partial<WorkStepRow> = {},
  ): WorkStepRow => ({
    id,
    at: ago(secAgo),
    work_ref: workRef,
    ask_ref: null,
    turn_id: TASK_STEPS_TURN_ID,
    turn_kind: 'student',
    step_no: id,
    kind,
    label,
    state: null,
    item_count: null,
    source_kind: 'task',
    in_message_id: null,
    task_id: TASK_STEPS_TASK_ID,
    ...extra,
  });
  return {
    messages: [
      {
        id: TASK_STEPS_MSG_ID,
        direction: 'in',
        body: '이번 학기 출결 확인해 줘',
        card: null,
        card_ref: null,
        created_at: ago(14),
        read_at: ago(13),
      },
      {
        id: 'q2',
        direction: 'out',
        body: '학교 사이트에서 출결을 확인해 볼게요.',
        card: null,
        card_ref: null,
        created_at: ago(12),
      },
    ],
    tasks: [
      {
        id: TASK_STEPS_TASK_ID,
        goal: '출결 확인',
        status: 'running',
        created_at: ago(11),
        stage: 'browser',
        block: null,
      },
    ],
    approvals: [],
    workSteps: [
      step(1, 11, 'tool_call', 'request_login', { source_kind: 'lms' }),
      step(2, 9, 'tool_result', 'request_login', { state: 'ok', source_kind: 'lms' }),
      step(3, 8.5, 'tool_call', 'browser_open'),
      step(4, 7, 'tool_result', 'browser_open', { state: 'ok' }),
      step(5, 6, 'wait', 'wait.task', { source_kind: 'system' }),
    ],
  };
}

export const QA_TASK_SNAPSHOTS: Record<string, ChatSnapshot> = {
  taskLogin: snap(task(12, 'login')),
  taskStage: snap(task(5, 'reading_fresh')),
  taskSlow: snap(task(90, 'browser')),
  taskWaiting: snap(task(40, 'waiting_student')),
  taskBlocked: snap(
    task(30, 'blocked', {
      reason_code: 'site_down',
      fact_line: '학교 사이트가 점검 중이라 지금은 읽지 못했어요.',
      student_needed: false,
    }),
  ),
  taskSteps: taskStepsScene(),
};
