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
            direction: 'out',
            body: '네',
            card: null,
            created_at: '2026-03-04T01:01:00Z',
          },
          {
            id: 'm1',
            direction: 'in',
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
  it('ai_submit 승인 행만 AI 사용 확인이 필요한 카드가 된다', () => {
    const row = (id: string, action: string) => ({
      id,
      task_id: 't1',
      tier: 'approve',
      action,
      summary: null,
      status: 'pending',
    });
    const items = buildLive(snap({ approvals: [row('a1', 'ai_submit'), row('a2', 'left_click')] }));
    expect(items).toMatchObject([
      { kind: 'approval', approvalId: 'a1', what: '과제 제출', aiUse: true },
      { kind: 'approval', approvalId: 'a2', what: 'left_click', aiUse: false },
    ]);
  });
  it('인증번호와 간편인증 행은 라이브 뷰 카드가 아니라 채팅 카드가 된다', () => {
    const row = (id: string, action: string) => ({
      id,
      task_id: 't1',
      tier: 'human',
      action,
      summary: '요청',
      status: 'pending',
    });
    const items = buildLive(
      snap({ approvals: [row('a1', 'otp'), row('a2', 'easy_auth'), row('a3', 'handoff')] }),
    );
    expect(items.map((i) => i.kind)).toEqual(['otp', 'easy_auth', 'handoff']);
    expect(items[0]).toMatchObject({ approvalId: 'a1' });
  });
  it('넘겨받기 계열 카드는 작업 id를 들고 있어 라이브 뷰가 그 작업을 연다', () => {
    const row = (id: string, action: string, task_id: string | null) => ({
      id,
      task_id,
      tier: 'human',
      action,
      summary: '요청',
      status: 'pending',
    });
    const items = buildLive(
      snap({
        approvals: [row('a1', 'otp', 't1'), row('a2', 'handoff', 't2'), row('a3', 'x', null)],
      }),
    );
    expect(items).toMatchObject([{ taskId: 't1' }, { taskId: 't2' }, { taskId: null }]);
  });
  it('워커의 결과 보고 행은 끝난 작업의 결과 카드가 되고 작업의 일반 카드는 숨긴다', () => {
    const items = buildLive(
      snap({
        tasks: [
          { id: 't1', goal: '제목 알려줘', status: 'done', created_at: '2026-03-04T01:00:00Z' },
        ],
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '제목은 Example Domain입니다.',
            card: null,
            card_ref: 'result:t1',
            created_at: '2026-03-04T01:00:09Z',
          },
        ],
      }),
    );
    expect(items).toEqual([{ id: 'm1', kind: 'result', title: '제목은 Example Domain입니다.' }]);
  });
  it('실패한 작업의 보고 행은 결과 카드가 아니라 문장이다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: 't1', goal: '조회', status: 'failed', created_at: '2026-03-04T01:00:00Z' }],
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '작업을 끝내지 못했습니다.',
            card: null,
            card_ref: 'result:t1',
            created_at: '2026-03-04T01:00:09Z',
          },
        ],
      }),
    );
    expect(items.map((i) => i.kind)).toEqual(['labre']);
  });
  it('첨부와 보낸 말은 card.text로 내 말풍선, 작업 제목에서 첨부 줄은 뺀다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'in',
            body: null,
            card: { task_id: 't1', text: '올려줘' },
            created_at: '2026-03-04T01:00:00Z',
          },
        ],
        tasks: [
          {
            id: 't1',
            goal: '올려줘\n[첨부 파일 id=f1 이름=a.txt]',
            status: 'running',
            created_at: '2026-03-04T01:00:01Z',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : 'title' in i ? i.title : ''])).toEqual([
      ['me', '올려줘'],
      ['task', '올려줘'],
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
