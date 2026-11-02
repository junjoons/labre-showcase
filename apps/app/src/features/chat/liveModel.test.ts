import { describe, expect, it } from 'vitest';
import { buildLive, mergeRow, toApprovalScope, type ChatSnapshot } from './liveModel';

const snap = (over: Partial<ChatSnapshot> = {}): ChatSnapshot => ({
  messages: [],
  tasks: [],
  approvals: [],
  steps: [],
  ...over,
});

describe('buildLive', () => {
  it('메시지를 방향에 따라 말풍선으로', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm2',
            direction: 'outbound',
            body: '네',
            card: null,
            created_at: '2026-03-04T01:01:00Z',
          },
          {
            id: 'm1',
            direction: 'inbound',
            body: '안녕',
            card: null,
            created_at: '2026-03-04T01:00:00Z',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['me', '안녕'],
      ['labre', '네'],
    ]);
  });
  it('진행 중 작업은 단계 타임라인, 마지막 단계만 active', () => {
    const items = buildLive(
      snap({
        tasks: [
          { id: 't1', goal: '장학 신청', status: 'running', created_at: '2026-03-04T01:00:00Z' },
        ],
        steps: [
          { id: 1, task_id: 't1', action: '공지 확인', target: null, result: null },
          { id: 2, task_id: 't1', action: '작성', target: null, result: null },
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'task-t1',
        kind: 'task',
        taskId: 't1',
        title: '장학 신청',
        steps: [
          { label: '공지 확인', state: 'done' },
          { label: '작성', state: 'active' },
        ],
      },
    ]);
  });
  it('승인 대기는 승인 카드, 사람 몫은 넘겨받기 카드, 결정된 건은 숨긴다', () => {
    const items = buildLive(
      snap({
        approvals: [
          {
            id: 'a1',
            task_id: 't1',
            tier: 'approve',
            action: 'submit',
            summary: '신청서 제출',
            status: 'pending',
          },
          {
            id: 'a2',
            task_id: 't1',
            tier: 'human',
            action: 'captcha',
            summary: '보안 문자',
            status: 'pending',
          },
          {
            id: 'a3',
            task_id: 't1',
            tier: 'approve',
            action: 'submit',
            summary: '끝',
            status: 'approved',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.kind, i.id])).toEqual([
      ['approval', 'approval-a1'],
      ['handoff', 'approval-a2'],
    ]);
  });
  it('끝난 작업은 결과 카드, 실패와 취소는 문장', () => {
    const items = buildLive(
      snap({
        tasks: [
          { id: 't1', goal: '신청', status: 'done', created_at: '2026-03-04T01:00:00Z' },
          { id: 't2', goal: '조회', status: 'failed', created_at: '2026-03-04T01:00:01Z' },
          { id: 't3', goal: '메모', status: 'cancelled', created_at: '2026-03-04T01:00:02Z' },
        ],
      }),
    );
    expect(items.map((i) => i.kind)).toEqual(['result', 'labre', 'labre']);
  });
});

describe('mergeRow', () => {
  it('같은 id는 바꾸고 새 id는 붙인다', () => {
    const a = [{ id: 'x', v: 1 }];
    expect(mergeRow(a, { id: 'x', v: 2 })).toEqual([{ id: 'x', v: 2 }]);
    expect(mergeRow(a, { id: 'y', v: 3 })).toHaveLength(2);
  });
});

describe('toApprovalScope', () => {
  it('기간은 until로', () => {
    expect(toApprovalScope('period')).toBe('until');
    expect(toApprovalScope('task')).toBe('task');
  });
});
