import { describe, expect, it } from 'vitest';
import { buildLive, type LiveInput } from './liveModel';

// D-641: 승인 행에 created_at(051)이 있으면 카드는 그 시각에 놓인다. 없거나 읽을 수 없으면 옛 규칙(작업 바로 뒤, 작업을 못 찾으면 맨 끝).
const snap = (over: Partial<LiveInput> = {}): LiveInput => ({
  messages: [],
  tasks: [],
  approvals: [],
  ...over,
});
const msg = (id: string, direction: 'in' | 'out', body: string, created_at: string) => ({
  id,
  direction,
  body,
  card: null,
  created_at,
});
const task = {
  id: 't1',
  goal: '작업',
  status: 'waiting_human',
  created_at: '2026-03-04T02:00:00Z',
};
const approval = (over: Record<string, unknown> = {}) => ({
  id: 'a1',
  task_id: 't1' as string | null,
  tier: 'human',
  action: 'captcha',
  summary: '직접 필요',
  status: 'pending',
  // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) 넘겨받기 카드가 생긴다. 이 시험은 카드 자리만 본다.
  phase: 'requested',
  deadline_at: null,
  ...over,
});
const ids = (items: { id: string }[]) => items.map((i) => i.id);
// 작업이 만들어진 바로 뒤 Labre 답이 저장되고, 승인은 한참 뒤에 생긴 대화
const messages = [
  msg('m1', 'in', '해 줘', '2026-03-04T02:00:00Z'),
  msg('m2', 'out', '알겠어요', '2026-03-04T02:00:05Z'),
];

describe('buildLive 승인 카드 자리 (D-641)', () => {
  it('(1) created_at이 있으면 카드가 Labre 답 아래에 온다', () => {
    const items = buildLive(
      snap({
        messages,
        tasks: [task],
        approvals: [approval({ created_at: '2026-03-04T02:03:00Z' })],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'task-t1', 'm2', 'approval-a1']);
  });
  it('(2) created_at이 없으면 지금처럼 작업 바로 뒤(답 위)에 온다', () => {
    const items = buildLive(snap({ messages, tasks: [task], approvals: [approval()] }));
    expect(ids(items)).toEqual(['m1', 'task-t1', 'approval-a1', 'm2']);
  });
  it('(3) created_at이 null이거나 읽을 수 없으면 지금 규칙이다', () => {
    for (const created_at of [null, 'not-a-time', '']) {
      const items = buildLive(
        snap({ messages, tasks: [task], approvals: [approval({ created_at })] }),
      );
      expect(ids(items)).toEqual(['m1', 'task-t1', 'approval-a1', 'm2']);
    }
    // 작업을 못 찾고 시각도 없으면 맨 끝
    const orphan = buildLive(
      snap({ messages, approvals: [approval({ task_id: 'gone', created_at: null })] }),
    );
    expect(ids(orphan).at(-1)).toBe('approval-a1');
  });
  it('(4) 작업 id가 없는 승인도 created_at이 있으면 시간 순서에 맞는 자리에 온다', () => {
    const items = buildLive(
      snap({
        messages: [...messages, msg('m3', 'out', '또', '2026-03-04T03:00:00Z')],
        approvals: [approval({ task_id: null, created_at: '2026-03-04T02:30:00Z' })],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'm2', 'approval-a1', 'm3']);
  });
  it('(5) 시각 표기가 달라도(+00:00, 마이크로초) 시간 순으로 비교된다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('m1', 'in', '해 줘', '2026-03-04T02:00:00.100000+00:00'),
          msg('m2', 'out', '답', '2026-03-04T02:00:05.500000+00:00'),
        ],
        tasks: [{ ...task, created_at: '2026-03-04T02:00:00.100000+00:00' }],
        approvals: [
          approval({ id: 'a1', created_at: '2026-03-04T02:00:05.600000+00:00' }),
          approval({ id: 'a2', created_at: '2026-03-04T02:00:05.400000+00:00' }),
        ],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'task-t1', 'approval-a2', 'm2', 'approval-a1']);
  });
});
