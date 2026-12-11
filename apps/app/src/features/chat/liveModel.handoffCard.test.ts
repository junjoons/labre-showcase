import { describe, expect, it } from 'vitest';
import { buildLive, taskActionsVisible, taskStatusLine, type LiveInput } from './liveModel';
import { taskCardView } from './cards/taskCardModel';

// 넘겨받기 카드 v2: buildLive의 handoff 항목은 phase('requested'|'controlling')를 싣고, 화면이 없는 승인(stalled)은 항목이 없다.
const NOW = Date.parse('2026-03-04T01:10:00Z');
const FUTURE = '2026-03-04T01:12:00Z';
const PAST = '2026-03-04T01:09:59Z';

const snap = (over: Partial<LiveInput> = {}): LiveInput => ({
  messages: [],
  tasks: [],
  approvals: [],
  ...over,
});
const task = (status: string) => ({
  id: 't1',
  goal: '장학 신청',
  status,
  created_at: '2026-03-04T01:00:00Z',
});
const human = (over: Record<string, unknown> = {}) => ({
  id: 'h1',
  task_id: 't1',
  tier: 'human',
  action: 'handoff',
  summary: '보안 문자는 직접 입력해 주세요',
  status: 'pending',
  ...over,
});
const handoffs = (s: LiveInput) => buildLive(s, NOW).filter((i) => i.kind === 'handoff');

describe('넘겨받기 카드 v2: buildLive handoff 항목', () => {
  it('(1) phase requested + 작업 waiting_human → phase requested, finishable true', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: FUTURE })],
    });
    expect(handoffs(s)).toEqual([
      {
        id: 'approval-h1',
        kind: 'handoff',
        taskId: 't1',
        reason: '보안 문자는 직접 입력해 주세요',
        phase: 'requested',
        finishable: true,
      },
    ]);
    expect(JSON.stringify(handoffs(s))).not.toContain('stalled');
  });

  it('(2) phase controlling(학생이 먼저 넘겨받아 deadline_at null) → phase controlling', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'controlling', deadline_at: null })],
    });
    expect(handoffs(s)).toMatchObject([{ phase: 'controlling', finishable: true }]);
  });

  it('Realtime 행처럼 evidence 통째로 와도 phase를 읽는다', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ evidence: { phase: 'controlling', deadline_at: null } })],
    });
    expect(handoffs(s)).toMatchObject([{ phase: 'controlling' }]);
  });

  it('(3) phase parked·finished·없음 → 항목 없음, 작업 카드는 남고 줄·중지는 없다(taskScreen stalled)', () => {
    const cases: Record<string, unknown>[] = [
      { phase: 'parked', deadline_at: FUTURE },
      { phase: 'finished', deadline_at: FUTURE },
      {},
    ];
    for (const over of cases) {
      const s = snap({ tasks: [task('waiting_human')], approvals: [human(over)] });
      const items = buildLive(s, NOW);
      expect(items.some((i) => i.kind === 'handoff')).toBe(false);
      const t = items.find((i) => i.kind === 'task');
      expect(t).toMatchObject({ kind: 'task', taskId: 't1', live: false, stalled: true });
      if (t?.kind !== 'task') throw new Error('task card missing');
      expect(
        taskCardView({
          line: taskStatusLine(t.stalled, t.live),
          actions: taskActionsVisible(t.taskId, null, t.stalled),
          hasOpenLive: t.live,
          hasStop: true,
        }),
      ).toEqual({ line: null, showOpenLive: false, showStop: false });
    }
  });

  it('(4) deadline_at이 지난 requested → 항목 없음', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: PAST })],
    });
    expect(handoffs(s)).toEqual([]);
    expect(buildLive(s, NOW).find((i) => i.kind === 'task')).toMatchObject({ stalled: true });
  });

  it('(5) 작업 행을 모르는 requested → 항목은 있고 finishable false', () => {
    const s = snap({ approvals: [human({ phase: 'requested', deadline_at: FUTURE })] });
    expect(handoffs(s)).toMatchObject([{ phase: 'requested', finishable: false }]);
  });

  it('(5) 작업이 waiting_human이 아닌 running이면 handoffLive가 false라 항목이 없다(stalled와 같은 규칙)', () => {
    const s = snap({
      tasks: [task('running')],
      approvals: [human({ phase: 'requested', deadline_at: FUTURE })],
    });
    expect(handoffs(s)).toEqual([]);
  });

  it('(6) 승인 status approved → 항목 없음', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ status: 'approved', phase: 'controlling', deadline_at: null })],
    });
    expect(handoffs(s)).toEqual([]);
  });

  it('(7) otp·easy_auth 카드와 지시 허가(basis order) 행은 지금과 같다', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [
        human({ id: 'a1', action: 'otp', summary: '인증번호' }),
        human({ id: 'a2', action: 'easy_auth', summary: '간편인증' }),
        human({
          id: 'a3',
          tier: 'approve',
          action: 'left_click',
          basis: 'order',
          status: 'approved',
        }),
        human({ id: 'a4', basis: 'order', phase: 'requested', deadline_at: FUTURE }),
      ],
    });
    expect(buildLive(s, NOW).filter((i) => i.kind !== 'task')).toEqual([
      { id: 'approval-a1', kind: 'otp', taskId: 't1', approvalId: 'a1', reason: '인증번호' },
      { id: 'approval-a2', kind: 'easy_auth', taskId: 't1', approvalId: 'a2', reason: '간편인증' },
    ]);
  });
});
