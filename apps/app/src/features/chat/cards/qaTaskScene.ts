// QA 빌드(EXPO_PUBLIC_QA=1) 전용(D-380). qaChatFixture가 가져다 쓴다: `-qaChatFixture taskLogin|taskStage|taskSlow|taskWaiting|taskBlocked`.
// 돌아가는 점·경과 시간·3칸 막대(D-493)가 있는 단계 카드와 60초 넘은 카드를 탭 없이 캡처한다. 실제 학생 데이터 없음.
import type { ChatSnapshot, TaskRow } from '../../../data/supabase/chatTypes';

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
};
