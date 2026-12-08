import { describe, expect, it } from 'vitest';
import { buildLive, type LiveItem } from './liveModel';
import type { StepsView } from './steps/stepsModel';
import {
  adoptTypingSlot,
  applyAliases,
  applyPending,
  dropPending,
  entryKind,
  FRESH_MS,
  isFresh,
  newPending,
  nextFresh,
  reuseItems,
  scrollPlan,
  statusLineIds,
  typingId,
  type FreshState,
} from './chatMotion';

const me = (id: string, text: string, read = false): LiveItem => ({ id, kind: 'me', text, read });
const labre = (id: string, text: string): LiveItem => ({ id, kind: 'labre', text });

describe('낙관적 보낸 말풍선', () => {
  it('서버 행이 없으면 맨 아래에 붙인다', () => {
    const server = [labre('a', '안녕')];
    const p = newPending(server, [], '질문', 1);
    expect(applyPending(server, [p])).toEqual([
      labre('a', '안녕'),
      { id: 'pending-1', kind: 'me', text: '질문' },
    ]);
  });

  it('서버 확정 행이 오면 같은 키를 유지하고 한 행만 남는다', () => {
    const before = [labre('a', '안녕')];
    const p = newPending(before, [], '질문', 1);
    const after = [labre('a', '안녕'), me('srv-9', '질문')];
    const out = applyPending(after, [p]);
    expect(out.map((i) => i.id)).toEqual(['a', 'pending-1']);
    expect(out[1]).toMatchObject({ kind: 'me', text: '질문' });
  });

  it('이전에 같은 말이 있었어도 새로 온 행에만 맞춘다', () => {
    const before = [me('old', '네')];
    const p = newPending(before, [], '네', 2);
    expect(applyPending(before, [p]).map((i) => i.id)).toEqual(['old', 'pending-2']);
    const after = [me('old', '네'), me('new', '네')];
    expect(applyPending(after, [p]).map((i) => i.id)).toEqual(['old', 'pending-2']);
  });

  it('같은 말을 연달아 보내면 순서대로 맞춘다', () => {
    const p1 = newPending([], [], '네', 1);
    const p2 = newPending([], [p1], '네', 2);
    expect(applyPending([], [p1, p2]).map((i) => i.id)).toEqual(['pending-1', 'pending-2']);
    const one = [me('s1', '네')];
    expect(applyPending(one, [p1, p2]).map((i) => i.id)).toEqual(['pending-1', 'pending-2']);
    const two = [me('s1', '네'), me('s2', '네')];
    expect(applyPending(two, [p1, p2]).map((i) => i.id)).toEqual(['pending-1', 'pending-2']);
  });

  it('실패한 말풍선을 지워도 뒤 말풍선은 제 행에 맞는다', () => {
    const p1 = newPending([], [], '네', 1);
    const p2 = newPending([], [p1], '네', 2);
    const rest = dropPending([p1, p2], 'pending-1');
    expect(rest).toEqual([p2]);
    expect(applyPending([me('s1', '네')], rest).map((i) => i.id)).toEqual(['pending-2']);
  });

  it('확정 전에는 이전 말풍선의 읽음을 숨긴다', () => {
    const server = [me('m1', '이전', true)];
    const p = newPending(server, [], '새 말', 3);
    const out = applyPending(server, [p]);
    expect(out[0]).toMatchObject({ id: 'm1', read: false });
  });

  it('확정되면 읽음은 서버 값을 따른다', () => {
    const server = [me('m1', '이전'), me('m2', '새 말', true)];
    const p = newPending([me('m1', '이전')], [], '새 말', 3);
    const out = applyPending(server, [p]);
    expect(out[1]).toMatchObject({ id: 'pending-3', read: true });
  });

  it('입력 중 말풍선이 있으면 보낸 말풍선은 그 앞에 둔다', () => {
    const server: LiveItem[] = [labre('a', '안녕'), { id: 'typing-0', kind: 'typing' }];
    const p = newPending(server, [], '질문', 4);
    expect(applyPending(server, [p]).map((i) => i.id)).toEqual(['a', 'pending-4', 'typing-0']);
  });

  it('원본 배열을 바꾸지 않는다', () => {
    const server = [me('s1', '네')];
    const copy = JSON.stringify(server);
    applyPending(server, [newPending([], [], '네', 1)]);
    expect(JSON.stringify(server)).toBe(copy);
  });
});

describe('입력 중 말풍선 자리', () => {
  it('입력 중 키는 별칭 개수로 달라진다', () => {
    expect(typingId({})).toBe('typing-0');
    expect(typingId({ x: 'typing-0' })).toBe('typing-1');
  });

  it('답이 오면 첫 새 항목이 입력 중 말풍선의 키를 물려받는다', () => {
    const prev = ['m1', 'typing-0'];
    const next = [me('m1', '질문'), labre('r1', '답이에요')];
    const aliases = adoptTypingSlot({}, prev, next);
    expect(aliases).toEqual({ r1: 'typing-0' });
    expect(applyAliases(next, aliases).map((i) => i.id)).toEqual(['m1', 'typing-0']);
  });

  it('이미 물려받은 별칭은 다음 갱신에도 유지된다', () => {
    const aliases = { r1: 'typing-0' };
    const next = [me('m1', '질문'), labre('r1', '답이에요')];
    expect(adoptTypingSlot(aliases, ['m1', 'typing-0'], next)).toEqual(aliases);
    expect(adoptTypingSlot(aliases, ['m1', 'typing-0'], [...next, labre('r2', '또')])).toEqual(
      aliases,
    );
  });

  it('입력 중이 계속이거나 처음부터 없으면 별칭을 만들지 않는다', () => {
    const next = [me('m1', '질문'), labre('r1', '답'), { id: 'typing-0', kind: 'typing' } as const];
    expect(adoptTypingSlot({}, ['m1', 'typing-0'], next)).toEqual({});
    expect(adoptTypingSlot({}, ['m1'], [me('m1', '질문'), labre('r1', '답')])).toEqual({});
  });

  it('새 항목이 보낸 말풍선뿐이면 입력 중 자리를 넘기지 않는다', () => {
    expect(adoptTypingSlot({}, ['m1', 'typing-0'], [me('m1', '질문'), me('m2', '또')])).toEqual({});
  });

  it('입력 중이 사라지고 새 항목이 없으면 별칭도 없다', () => {
    expect(adoptTypingSlot({}, ['m1', 'typing-0'], [me('m1', '질문')])).toEqual({});
  });
});

describe('새로 들어온 항목 표시', () => {
  const empty: FreshState = { known: new Set(), fresh: new Map() };

  it('준비 전에는 아무것도 알리지 않는다', () => {
    expect(nextFresh(empty, ['a', 'b'], 100, false)).toBe(empty);
  });

  it('처음 본 목록은 모두 기존 항목이다', () => {
    const s = nextFresh(empty, ['a', 'b'], 100, true);
    expect(isFresh(s, 'a', 100)).toBe(false);
    expect([...s.known]).toEqual(['a', 'b']);
  });

  it('그 뒤에 생긴 항목만 잠시 새 항목이다', () => {
    const s1 = nextFresh(empty, ['a'], 100, true);
    const s2 = nextFresh(s1, ['a', 'b'], 200, true);
    expect(isFresh(s2, 'a', 200)).toBe(false);
    expect(isFresh(s2, 'b', 200)).toBe(true);
    expect(isFresh(s2, 'b', 200 + FRESH_MS + 1)).toBe(false);
  });

  it('바뀐 게 없으면 같은 객체를 돌려준다', () => {
    const s1 = nextFresh(empty, ['a'], 100, true);
    expect(nextFresh(s1, ['a'], 150, true)).toBe(s1);
  });

  it('빈 목록으로 준비된 뒤 처음 들어온 항목도 새 항목이다', () => {
    const s1 = nextFresh(empty, [], 100, true);
    const s2 = nextFresh(s1, ['a'], 200, true);
    expect(isFresh(s2, 'a', 200)).toBe(true);
  });
});

describe('항목 객체 재사용', () => {
  it('내용이 같은 항목은 이전 객체를 그대로 쓴다', () => {
    const prev = [me('a', '안녕'), labre('b', '네')];
    const next = [me('a', '안녕'), labre('b', '네'), labre('c', '새 말')];
    const out = reuseItems(prev, next);
    expect(out[0]).toBe(prev[0]);
    expect(out[1]).toBe(prev[1]);
    expect(out[2]).toBe(next[2]);
  });

  it('내용이 바뀐 항목만 새 객체다', () => {
    const prev = [me('a', '안녕', false)];
    const out = reuseItems(prev, [me('a', '안녕', true)]);
    expect(out[0]).not.toBe(prev[0]);
    expect(out[0]).toMatchObject({ read: true });
  });

  it('모두 같으면 배열도 그대로다', () => {
    const prev = [me('a', '안녕')];
    expect(reuseItems(prev, [me('a', '안녕')])).toBe(prev);
  });
});

describe('맨 아래 스크롤 결정', () => {
  it('보낸 직후에는 위에 있어도 한 번 내린다', () => {
    expect(scrollPlan({ stick: true, nearBottom: false, offset: 600, reduce: false })).toEqual({
      scroll: true,
      animated: true,
    });
  });

  it('맨 아래 근처면 새 항목의 레이아웃 움직임에 맡기고 따로 스크롤하지 않는다', () => {
    expect(scrollPlan({ stick: false, nearBottom: true, offset: 0, reduce: false })).toEqual({
      scroll: false,
      animated: false,
    });
  });

  it('맨 아래에서 조금 떠 있으면 부드럽게 붙인다', () => {
    expect(scrollPlan({ stick: false, nearBottom: true, offset: 60, reduce: false })).toEqual({
      scroll: true,
      animated: true,
    });
  });

  it('위로 올려 읽는 중이면 내리지 않는다', () => {
    expect(scrollPlan({ stick: false, nearBottom: false, offset: 900, reduce: false })).toEqual({
      scroll: false,
      animated: false,
    });
  });

  it('동작 줄이기면 즉시 이동한다', () => {
    expect(scrollPlan({ stick: true, nearBottom: false, offset: 600, reduce: true })).toEqual({
      scroll: true,
      animated: false,
    });
  });
});

describe('등장 방식(동작 줄이기 포함)', () => {
  const base = { kind: 'labre', fresh: true, settled: true };
  it('평소: 보낸 말풍선은 스프링, 새 행은 아래서 올라오는 페이드, 칸 내용이 바뀌면 페이드, 처음 그릴 때는 없음', () => {
    expect(entryKind({ ...base, kind: 'me', reduce: false })).toBe('send');
    expect(entryKind({ ...base, reduce: false })).toBe('row');
    expect(entryKind({ ...base, fresh: false, reduce: false })).toBe('swap');
    expect(entryKind({ ...base, fresh: false, settled: false, reduce: false })).toBe('none');
  });
  it("'한 일' 접힘 줄은 새 행 등장(row) 대신 전용 등장 하나만, 동작 줄이기면 크로스페이드", () => {
    expect(entryKind({ ...base, kind: 'steps', reduce: false })).toBe('steps');
    expect(entryKind({ ...base, kind: 'steps', fresh: false, settled: false, reduce: false })).toBe(
      'none',
    );
    expect(entryKind({ ...base, kind: 'steps', reduce: true })).toBe('fade');
  });
  it('동작 줄이기: 스프링·이동·확대 없이 제자리 크로스페이드만(새 행·칸 교체), 처음 그릴 때는 없음', () => {
    expect(entryKind({ ...base, kind: 'me', reduce: true })).toBe('fade');
    expect(entryKind({ ...base, reduce: true })).toBe('fade');
    expect(entryKind({ ...base, fresh: false, reduce: true })).toBe('fade');
    expect(entryKind({ ...base, fresh: false, settled: false, reduce: true })).toBe('none');
  });
});

describe('상태 안내 말풍선(작업 카드 바로 위 한 문장)', () => {
  it('작업 카드 바로 앞의 받은 말풍선만 해당한다', () => {
    const rows = [
      { id: 'a', kind: 'me' },
      { id: 'b', kind: 'labre' },
      { id: 'c', kind: 'labre' },
      { id: 'd', kind: 'task' },
      { id: 'e', kind: 'labre' },
      { id: 'f', kind: 'approval' },
    ];
    expect([...statusLineIds(rows)]).toEqual(['c']);
  });
  it('목 대화의 작업 카드(kind card, card task)도 같다. 내 말풍선·입력 중은 해당 없음', () => {
    const rows = [
      { id: 'm', kind: 'me' },
      { id: 'l', kind: 'labre' },
      { id: 'c', kind: 'card', card: 'task' },
      { id: 'x', kind: 'typing' },
      { id: 'y', kind: 'card', card: 'approval' },
    ];
    expect([...statusLineIds(rows)]).toEqual(['l']);
    expect(
      statusLineIds([
        { id: 'm', kind: 'me' },
        { id: 't', kind: 'task' },
      ]).size,
    ).toBe(0);
  });
});

describe('한 일 행(D-544)', () => {
  const steps = (id: string): LiveItem => {
    const view: StepsView = {
      workRef: id,
      status: 'running',
      tone: null,
      head: { iconKind: 'spinner', toolCount: 0, startedAtMs: 0, endedAtMs: null },
      lines: [],
      defaultOpen: true,
      taskIds: [],
      a11yHead: '',
    };
    return { id: `steps:${id}`, kind: 'steps', workRef: id, view: { ...view }, taskId: null };
  };
  it('상태 안내 말풍선은 한 일 행 앞에서는 평소 크기', () => {
    const rows = [
      { id: 'a', kind: 'labre' },
      { id: 's', kind: 'steps' },
      { id: 'b', kind: 'labre' },
    ];
    expect(statusLineIds(rows).size).toBe(0);
  });
  it('id 기반 함수가 오류 없이 지나간다', () => {
    const list = [me('u', '안녕'), steps('m:1'), labre('b', '네')];
    expect(applyAliases(list, { b: 'typing-0' }).map((i) => i.id)).toEqual([
      'u',
      'steps:m:1',
      'typing-0',
    ]);
    expect(
      applyPending(list, [{ id: 'pending-1', text: '안녕', base: 0 }]).map((i) => i.id),
    ).toEqual(['pending-1', 'steps:m:1', 'b']);
    expect(adoptTypingSlot({}, ['typing-0'], list)).toEqual({ 'steps:m:1': 'typing-0' });
    expect(reuseItems(list, [me('u', '안녕'), steps('m:1'), labre('b', '네')])).toBe(list);
  });
});

describe('작업 카드 대체와 statusLineIds(D-549)', () => {
  const U1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const T1 = '11111111-1111-4111-8111-111111111111';
  const TURN = '22222222-2222-4222-8222-222222222222';
  const base = {
    messages: [
      {
        id: U1,
        direction: 'in',
        body: '출결 확인해 줘',
        card: null,
        created_at: '2026-12-07T01:00:00Z',
      },
      {
        id: 'b1',
        direction: 'out',
        body: '출결을 확인하고 있어요.',
        card: null,
        created_at: '2026-12-07T01:00:01Z',
      },
    ],
    tasks: [{ id: T1, goal: '출결 확인', status: 'running', created_at: '2026-12-07T01:00:02Z' }],
    approvals: [],
  };

  it('발걸음 행이 있는 작업은 task 행이 없어져 앞 말풍선이 평소 크기가 된다', () => {
    const items = buildLive({
      ...base,
      workSteps: [
        {
          id: 1,
          at: '2026-12-07T01:00:02Z',
          work_ref: `m:${U1}`,
          ask_ref: null,
          turn_id: TURN,
          turn_kind: 'student',
          step_no: 1,
          kind: 'tool_call',
          label: 'request_login',
          state: null,
          item_count: null,
          source_kind: 'lms',
          in_message_id: null,
          task_id: T1,
        },
      ],
    });
    expect(items.map((i) => i.kind)).toEqual(['me', 'labre', 'steps']);
    expect([...statusLineIds(items)]).toEqual([]);
  });

  it('발걸음 행이 없는 작업은 지금처럼 앞 말풍선이 상태 안내 크기가 된다', () => {
    const items = buildLive(base);
    expect(items.map((i) => i.kind)).toEqual(['me', 'labre', 'task']);
    expect([...statusLineIds(items)]).toEqual(['b1']);
  });
});
