import { describe, expect, it } from 'vitest';
import {
  buildLive,
  focusTarget,
  isTyping,
  mergeRow,
  activeTaskId,
  dockApproval,
  tabBarHidden,
  taskActionsVisible,
  taskRunning,
  taskScreen,
  taskStatusLine,
  typingChange,
  type ChatSnapshot,
  type LiveInput,
} from './liveModel';
import {
  schoolLoginCardRef,
  schoolLoginResultRef,
} from '../../../../../packages/shared/src/schema/school-login-card';
import {
  schoolLoginCardBody,
  schoolLoginResultBody,
} from '../../../../../packages/shared/src/templates/school-login';
import { readQaChatFixture } from './qaChatFixture';
import { handoffCopy, taskCardView } from './cards/taskCardModel';

const snap = (over: Partial<LiveInput> = {}): LiveInput => ({
  messages: [],
  tasks: [],
  approvals: [],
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
  it('진행 중 작업 카드에는 단계 목록이 없고, 볼 화면이 없으면 라이브 뷰도 없다(D-262)', () => {
    const items = buildLive(
      snap({
        tasks: [
          { id: 't1', goal: '장학 신청', status: 'running', created_at: '2026-03-04T01:00:00Z' },
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'task-t1',
        kind: 'task',
        taskId: 't1',
        title: '장학 신청',
        live: false,
        stalled: false,
      },
    ]);
    expect(JSON.stringify(items)).not.toMatch(/screenshot|read_page|navigate|steps/);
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
      { kind: 'approval', approvalId: 'a2', what: '웹에서 진행할 일', where: '', aiUse: false },
    ]);
  });
  it('승인 카드 줄은 evidence 조각에서 만들고 도구 이름은 내보내지 않는다(D-243)', () => {
    const items = buildLive(
      snap({
        approvals: [
          {
            id: 'a1',
            task_id: 't1',
            tier: 'approve',
            action: 'left_click',
            summary: null,
            status: 'pending',
            kinds: ['click'],
            fields: [
              { key: 'site', label: '어디에', value: 'learning.hanyang.ac.kr', hash: 'h' },
              { key: 'target', label: '대상', value: '제출', hash: 'h' },
              { key: 'value:e1', label: '제목', value: '3주차 보고서', hash: 'h' },
            ],
            changed: null,
            ai_submission: false,
          },
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'approval-a1',
        kind: 'approval',
        taskId: 't1',
        approvalId: 'a1',
        what: '제출 · "제출"',
        where: 'learning.hanyang.ac.kr',
        values: [{ label: '제목', value: '3주차 보고서' }],
        reason: null,
        aiUse: false,
      },
    ]);
  });
  it('지시 허가 기록 행(basis order)은 승인 카드가 아니다', () => {
    const items = buildLive(
      snap({
        approvals: [
          {
            id: 'o1',
            task_id: 't1',
            tier: 'approve',
            action: 'left_click',
            summary: null,
            status: 'approved',
            basis: 'order',
          },
        ],
      }),
    );
    expect(items).toEqual([]);
  });
  it('결과 글 끝의 한 일 목록은 보고문과 따로 싣는다(D-243)', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '냈어요.\n\n시키신 대로 승인 카드 없이 한 일:\n- 과제 제출 · x.ac.kr · 11/20 14:03',
            card: { order_done: [{ what: 'submit', site: 'x.ac.kr', at: 'z', ok: true }] },
            card_ref: 'result:t1',
            created_at: '2026-03-04T01:00:00Z',
          },
        ],
        tasks: [{ id: 't1', goal: 'g', status: 'done', created_at: '2026-03-04T00:00:00Z' }],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'result',
        title: '냈어요.',
        done: [{ text: '과제 제출 · x.ac.kr · 11/20 14:03', ok: true }],
      },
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
  it('card.task_id가 있는 secure_login 차단 행은 그 작업의 보고라 실패 문장이 따로 또 나오지 않는다(D-38)', () => {
    const block = {
      id: 'm1',
      direction: 'out',
      body: '비밀번호는 보안 로그인으로 입력해 주세요.',
      card: { task_id: 't1' },
      card_ref: 'secure_login',
      created_at: '2026-03-04T01:00:09Z',
    };
    const failed = {
      id: 't1',
      goal: '조회',
      status: 'failed',
      created_at: '2026-03-04T01:00:00Z',
      finished_at: '2026-03-04T01:00:08Z',
    };
    const items = buildLive(snap({ tasks: [failed], messages: [block] }));
    expect(items).toEqual([
      { id: 'm1', kind: 'labre', text: '비밀번호는 보안 로그인으로 입력해 주세요.' },
    ]);
    // task_id가 없는 secure_login 행은 작업과 이어지지 않아 실패 문장도 그대로 보인다
    const loose = buildLive(snap({ tasks: [failed], messages: [{ ...block, card: null }] }));
    expect(loose.map((i) => i.id)).toEqual(['fail-t1', 'm1']);
  });
  it('어시스턴트가 쓴 글(보고 행·답변)은 Markdown, 작업 제목으로 만든 템플릿 문구는 plain이다(D-38)', () => {
    const goal = '**장학** 신청';
    const mk = (status: string) =>
      buildLive(snap({ tasks: [{ id: 't1', goal, status, created_at: '2026-03-04T01:00:00Z' }] }));
    expect(mk('done')).toEqual([
      { id: 'result-t1', kind: 'result', title: '**장학** 신청을 마쳤어요', plain: true },
    ]);
    expect(mk('failed')[0]).toMatchObject({ kind: 'labre', plain: true });
    expect(mk('cancelled')[0]).toMatchObject({ kind: 'labre', plain: true });
    const row = (id: string, card_ref: string | null) => ({
      id,
      direction: 'out',
      body: '**결석은 없습니다.**',
      card: null,
      card_ref,
      created_at: '2026-03-04T01:00:09Z',
    });
    const [report] = buildLive(
      snap({
        tasks: [{ id: 't1', goal, status: 'done', created_at: '2026-03-04T01:00:00Z' }],
        messages: [row('m1', 'result:t1')],
      }),
    );
    expect(report).toEqual({ id: 'm1', kind: 'result', title: '**결석은 없습니다.**' });
    const [reply] = buildLive(snap({ messages: [row('m2', null)] }));
    expect(reply).toEqual({ id: 'm2', kind: 'labre', text: '**결석은 없습니다.**' });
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
          // 실패 문장과 10초 넘게 떨어져 있어 말풍선 묶기(D-236) 밖이다
          { id: 't3', goal: '메모', status: 'cancelled', created_at: '2026-03-04T01:00:12Z' },
        ],
      }),
    );
    expect(items.map((i) => i.kind)).toEqual(['result', 'labre', 'labre']);
  });
});

describe('buildLive 작업 제목(D-322)', () => {
  const titleFor = (goal: string | null) => {
    const [item] = buildLive(
      snap({
        tasks: [{ id: 't1', goal, status: 'running', created_at: '2026-03-04T01:00:00Z' }],
      }),
    );
    return item?.kind === 'task' ? item.title : undefined;
  };

  it('(a) 목표 뒤에 끝·학생 말 줄이 붙어도 첫 줄만 제목으로 쓴다', () => {
    expect(titleFor('청소 확인\n끝: 제목·날짜를 적어요\n학생 말: 정리해줘')).toBe('청소 확인');
    expect(titleFor('  청소 확인  \n끝: 제목·날짜를 적어요')).toBe('청소 확인');
  });

  it('(b) 한 줄 목표는 앞뒤 공백만 떼고 그대로 쓴다', () => {
    expect(titleFor('LMS 마감 확인')).toBe('LMS 마감 확인');
    expect(titleFor('  LMS 마감 확인  ')).toBe('LMS 마감 확인');
  });

  it('(c) 첫 줄이 빈 목표나 null은 작업으로 폴백한다', () => {
    expect(titleFor(null)).toBe('작업');
    expect(titleFor('')).toBe('작업');
    expect(titleFor('   ')).toBe('작업');
    expect(titleFor('\n끝: 제목·날짜를 적어요')).toBe('작업');
    expect(titleFor('   \n학생 말: 정리해줘')).toBe('작업');
  });

  it('(d) [첨부 파일 …] 꼬리가 있는 목표도 첫 줄만 쓴다', () => {
    expect(titleFor('올려줘\n[첨부 파일 id=f1 이름=a.txt]')).toBe('올려줘');
    expect(titleFor('올려줘\n세부 지시\n[첨부 파일 id=f1 이름=a.txt]')).toBe('올려줘');
  });
});

describe('buildLive 시간순(D-32)', () => {
  const msg = (id: string, direction: string, body: string, at: string) => ({
    id,
    direction,
    body,
    card: null,
    created_at: at,
  });
  const ids = (items: { id: string }[]) => items.map((i) => i.id);

  it('앞서 끝난 작업 카드와 넘겨받기 카드보다 나중에 보낸 말은 아래에 온다(실기기 재현)', () => {
    const items = buildLive(
      snap({
        tasks: [
          { id: 't1', goal: '과제 A', status: 'done', created_at: '2026-03-04T01:00:00Z' },
          { id: 't2', goal: '과제 B', status: 'waiting_human', created_at: '2026-03-04T01:05:00Z' },
          { id: 't3', goal: '과제 C', status: 'waiting_human', created_at: '2026-03-04T01:06:00Z' },
        ],
        approvals: [
          {
            id: 'a2',
            task_id: 't2',
            tier: 'human',
            action: 'captcha',
            summary: '직접 필요',
            status: 'pending',
          },
          {
            id: 'a3',
            task_id: 't3',
            tier: 'human',
            action: 'captcha',
            summary: '직접 필요',
            status: 'pending',
          },
        ],
        messages: [msg('m1', 'in', '새로 보낸 말', '2026-03-04T02:00:00Z')],
      }),
    );
    expect(ids(items).at(-1)).toBe('m1');
    expect(items.map((i) => i.kind)).toEqual([
      'result',
      'task',
      'handoff',
      'task',
      'handoff',
      'me',
    ]);
  });

  it('메시지와 카드가 생성 시각 하나로 섞인다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('m1', 'in', '첫 말', '2026-03-04T01:00:00Z'),
          msg('m2', 'out', '답', '2026-03-04T03:00:00Z'),
        ],
        tasks: [{ id: 't1', goal: '작업', status: 'running', created_at: '2026-03-04T02:00:00Z' }],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'task-t1', 'm2']);
  });

  it('승인 카드는 자기 작업 카드 바로 뒤에 온다', () => {
    const items = buildLive(
      snap({
        tasks: [
          {
            id: 't1',
            goal: '작업',
            status: 'waiting_approval',
            created_at: '2026-03-04T02:00:00Z',
          },
        ],
        approvals: [
          {
            id: 'a1',
            task_id: 't1',
            tier: 'approve',
            action: 'submit',
            summary: '제출',
            status: 'pending',
          },
        ],
        messages: [msg('m1', 'in', '말', '2026-03-04T02:00:00Z')],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'task-t1', 'approval-a1']);
  });

  it('끝난 작업의 보고 카드는 끝난 시각(finished_at)에 놓인다', () => {
    const items = buildLive(
      snap({
        tasks: [
          {
            id: 't1',
            goal: '작업',
            status: 'done',
            created_at: '2026-03-04T01:00:00Z',
            finished_at: '2026-03-04T04:00:00Z',
          },
        ],
        messages: [msg('m1', 'in', '그 사이에 보낸 말', '2026-03-04T02:00:00Z')],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'result-t1']);
  });

  it('같은 시각이면 id 순으로 안정 정렬한다', () => {
    const at = '2026-03-04T01:00:00Z';
    const a = buildLive(snap({ messages: [msg('b', 'in', '2', at), msg('a', 'out', '1', at)] }));
    const b = buildLive(snap({ messages: [msg('a', 'out', '1', at), msg('b', 'in', '2', at)] }));
    expect(ids(a)).toEqual(['a', 'b']);
    expect(ids(b)).toEqual(['a', 'b']);
  });

  it('시각 표기가 달라도(마이크로초, +00:00) 시간 순서로 비교한다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('m1', 'in', '나중', '2026-03-04T01:00:00.500000+00:00'),
          msg('m2', 'in', '먼저', '2026-03-04T01:00:00Z'),
        ],
      }),
    );
    expect(ids(items)).toEqual(['m2', 'm1']);
  });

  it('작업을 찾지 못한 승인 카드는 맨 끝에 둔다', () => {
    const items = buildLive(
      snap({
        approvals: [
          {
            id: 'a1',
            task_id: 'gone',
            tier: 'human',
            action: 'x',
            summary: '요청',
            status: 'pending',
          },
        ],
        messages: [msg('m1', 'in', '말', '2026-03-04T01:00:00Z')],
      }),
    );
    expect(ids(items)).toEqual(['m1', 'approval-a1']);
  });
});

describe('mergeRow', () => {
  it('같은 id는 바꾸고 새 id는 붙인다', () => {
    const a = [{ id: 'x', v: 1 }];
    expect(mergeRow(a, { id: 'x', v: 2 })).toEqual([{ id: 'x', v: 2 }]);
    expect(mergeRow(a, { id: 'y', v: 3 })).toHaveLength(2);
  });
});

describe('focusTarget', () => {
  const item = (id: string, kind: 'task' | 'approval' | 'handoff', taskId: string) =>
    ({ id, kind, taskId }) as never;
  it('prefers the approval card of the task', () => {
    const items = [
      item('task-t1', 'task', 't1'),
      item('approval-a', 'approval', 't1'),
      item('x', 'handoff', 't1'),
    ];
    expect(focusTarget(items, 't1')).toBe('approval-a');
  });
  it('falls back to the latest card of the task', () => {
    const items = [
      item('task-t1', 'task', 't1'),
      item('h', 'handoff', 't1'),
      item('o', 'task', 't2'),
    ];
    expect(focusTarget(items, 't1')).toBe('h');
  });
  it('is null while the card has not arrived', () => {
    expect(focusTarget([item('o', 'task', 't2')], 't1')).toBeNull();
    expect(focusTarget([], 't1')).toBeNull();
  });
});

const msg = (id: string, direction: string, at: string, read_at?: string | null) => ({
  id,
  direction,
  body: id,
  card: null,
  created_at: at,
  read_at,
});

describe('읽음 표시', () => {
  it('학생이 보낸 가장 최근 말풍선에만 read가 붙고 이전 것에는 붙지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('a', 'in', '2026-03-04T01:00:00Z', '2026-03-04T01:00:02Z'),
          msg('b', 'out', '2026-03-04T01:00:05Z'),
          msg('c', 'in', '2026-03-04T01:01:00Z', '2026-03-04T01:01:02Z'),
        ],
      }),
    );
    expect(items.map((i) => ('read' in i ? i.read : undefined))).toEqual([false, undefined, true]);
  });
  it('가장 최근 학생 말풍선의 read_at이 비었으면 아무 데도 읽음이 없다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('a', 'in', '2026-03-04T01:00:00Z', '2026-03-04T01:00:02Z'),
          msg('c', 'in', '2026-03-04T01:01:00Z', null),
        ],
      }),
    );
    expect(items.every((i) => !('read' in i) || !i.read)).toBe(true);
  });
});

describe('입력 중', () => {
  const now = Date.parse('2026-03-04T01:00:10Z');
  const base = [msg('a', 'in', '2026-03-04T01:00:00Z', '2026-03-04T01:00:02Z')];
  it('typing_until이 미래면 보이고 지났거나 없으면 숨긴다', () => {
    expect(isTyping(snap({ messages: base, typingUntil: '2026-03-04T01:00:40Z' }), now)).toBe(true);
    expect(isTyping(snap({ messages: base, typingUntil: '2026-03-04T01:00:10Z' }), now)).toBe(
      false,
    );
    expect(isTyping(snap({ messages: base, typingUntil: null }), now)).toBe(false);
    expect(isTyping(snap({ messages: base }), now)).toBe(false);
    expect(isTyping(snap({ messages: base, typingUntil: 'garbage' }), now)).toBe(false);
  });
  it('답이 도착하면 시각이 남아도 숨긴다', () => {
    const s = snap({
      messages: [...base, msg('b', 'out', '2026-03-04T01:00:08Z')],
      typingUntil: '2026-03-04T01:00:40Z',
    });
    expect(isTyping(s, now)).toBe(false);
  });
  it('conversation_state 변경 행을 시각으로 바꾼다. 삭제는 null', () => {
    expect(typingChange({ type: 'UPDATE', record: { typing_until: '2026-03-04T01:00:40Z' } })).toBe(
      '2026-03-04T01:00:40Z',
    );
    expect(typingChange({ type: 'UPDATE', record: { typing_until: null } })).toBeNull();
    expect(typingChange({ type: 'DELETE', record: { user_id: 'u1' } })).toBeNull();
  });
});

describe('buildLive 기억 카드(D-58)', () => {
  const row = (id: string, card: unknown, body = '기억했어요: 답은 짧게') => ({
    id,
    direction: 'out',
    body,
    card,
    created_at: `2026-03-04T01:0${id.slice(1)}:00Z`,
  });
  it('memory_saved·memory_forgotten 카드 행은 칩 항목이 된다', () => {
    const items = buildLive(
      snap({
        messages: [
          row('m1', { type: 'memory_saved', ref: 'm3', body: '답은 짧게' }),
          row('m2', { type: 'memory_forgotten', refs: ['m3', 'm4'], undo: true }, '지웠어요'),
        ],
      }),
    );
    expect(items).toEqual([
      { id: 'm1', kind: 'memory_saved', ref: 'm3', body: '답은 짧게' },
      { id: 'm2', kind: 'memory_forgotten', refs: ['m3', 'm4'], undo: true },
    ]);
  });
  it('모르는 카드 종류와 모양이 틀린 기억 카드는 지금처럼 글 말풍선', () => {
    const items = buildLive(
      snap({
        messages: [
          row('m1', { type: 'zzz_unknown' }, '낯선 카드'),
          row('m2', { type: 'memory_saved', ref: 'bad', body: '답은 짧게' }, '틀린 번호'),
          row('m3', { type: 'memory_forgotten', refs: [], undo: true }, '빈 목록'),
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['labre', '낯선 카드'],
      ['labre', '틀린 번호'],
      ['labre', '빈 목록'],
    ]);
  });
  it('지울 때 undo가 false인 카드는 되돌리기 없이', () => {
    const items = buildLive(
      snap({
        messages: [row('m1', { type: 'memory_forgotten', refs: ['m1'], undo: false }, '지움')],
      }),
    );
    expect(items[0]).toMatchObject({ kind: 'memory_forgotten', undo: false });
  });
});

describe('buildLive 루틴 카드(D-60)', () => {
  const row = (id: string, card: unknown, body = '알림을 만들었어요') => ({
    id,
    direction: 'out',
    body,
    card,
    created_at: `2026-03-04T01:0${id.slice(1)}:00Z`,
  });
  it('routine_saved·routine_cancelled 카드 행은 루틴 카드 항목이 된다', () => {
    const items = buildLive(
      snap({
        messages: [
          row('m1', {
            type: 'routine_saved',
            ref: 'r3',
            description: '매주 월 09:00 · 이번 주 마감',
            next_runs: ['2026-11-16T00:00:00.000Z', '2026-11-23T00:00:00.000Z'],
            status: 'active',
          }),
          row('m2', { type: 'routine_cancelled', ref: 'r4' }, '알림을 취소했어요'),
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'routine_saved',
        ref: 'r3',
        description: '매주 월 09:00 · 이번 주 마감',
        nextRuns: ['2026-11-16T00:00:00.000Z', '2026-11-23T00:00:00.000Z'],
        status: 'active',
      },
      { id: 'm2', kind: 'routine_cancelled', ref: 'r4' },
    ]);
  });
  it('status가 없으면 켜짐, 다음 실행은 3개까지만', () => {
    const iso = (d: number) => `2026-11-${10 + d}T00:00:00.000Z`;
    const [item] = buildLive(
      snap({
        messages: [
          row('m1', {
            type: 'routine_saved',
            ref: 'r1',
            description: 'x',
            next_runs: [iso(0), iso(1), iso(2), iso(3)],
          }),
        ],
      }),
    );
    expect(item).toMatchObject({ kind: 'routine_saved', status: 'active' });
    expect(item && 'nextRuns' in item ? item.nextRuns : []).toHaveLength(3);
  });
  it('꺼짐 카드는 paused', () => {
    const [item] = buildLive(
      snap({
        messages: [
          row('m1', {
            type: 'routine_saved',
            ref: 'r1',
            description: 'x',
            next_runs: [],
            status: 'paused',
          }),
        ],
      }),
    );
    expect(item).toMatchObject({ kind: 'routine_saved', status: 'paused', nextRuns: [] });
  });
  it('모양이 틀린 루틴 카드는 글 말풍선으로 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          row(
            'm1',
            { type: 'routine_saved', ref: 'm3', description: 'x', next_runs: [] },
            '틀린 번호',
          ),
          row(
            'm2',
            { type: 'routine_saved', ref: 'r3', description: '', next_runs: [] },
            '빈 설명',
          ),
          row(
            'm3',
            { type: 'routine_saved', ref: 'r3', description: 'x', next_runs: 'no' },
            '배열 아님',
          ),
          row(
            'm4',
            { type: 'routine_saved', ref: 'r3', description: 'x', next_runs: ['어제'] },
            '시각 아님',
          ),
          row('m5', { type: 'routine_cancelled', ref: 'x' }, '번호 없음'),
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['labre', '틀린 번호'],
      ['labre', '빈 설명'],
      ['labre', '배열 아님'],
      ['labre', '시각 아님'],
      ['labre', '번호 없음'],
    ]);
  });
});

describe('buildLive 같은 알림 카드 정리(D-324)', () => {
  const saved = (
    id: string,
    ref: string,
    description: string,
    at: string,
    status: 'active' | 'paused' = 'active',
  ) => ({
    id,
    direction: 'out',
    body: description,
    card: {
      type: 'routine_saved',
      ref,
      description,
      next_runs: ['2026-12-03T03:00:00.000Z'],
      status,
    },
    created_at: at,
  });
  const cancelled = (id: string, ref: string, at: string) => ({
    id,
    direction: 'out',
    body: '알림을 취소했어요',
    card: { type: 'routine_cancelled', ref },
    created_at: at,
  });
  const chat = (id: string, direction: 'in' | 'out', body: string, at: string) => ({
    id,
    direction,
    body,
    card: null,
    created_at: at,
  });

  it('(a) 같은 ref r1의 08:00 카드 뒤 12:00 카드 → 12:00만 남고 앞은 목록에 없다', () => {
    const items = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          saved('m2', 'r1', '매일 12:00 · 리마인드', '2026-12-02T14:05:00Z'),
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm2',
        kind: 'routine_saved',
        ref: 'r1',
        description: '매일 12:00 · 리마인드',
        nextRuns: ['2026-12-03T03:00:00.000Z'],
        status: 'active',
      },
    ]);
  });

  it('(b) 서로 다른 ref r1·r2 카드 둘은 둘 다 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 아침', '2026-12-02T14:00:00Z'),
          saved('m2', 'r2', '매일 12:00 · 점심', '2026-12-02T14:05:00Z'),
        ],
      }),
    );
    expect(items.map((i) => (i.kind === 'routine_saved' ? [i.id, i.ref, i.status] : []))).toEqual([
      ['m1', 'r1', 'active'],
      ['m2', 'r2', 'active'],
    ]);
  });

  it('(c) r1 카드 뒤 r1 취소 카드 → 앞 카드 status paused, 취소 카드도 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          cancelled('m2', 'r1', '2026-12-02T14:05:00Z'),
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'routine_saved',
        ref: 'r1',
        description: '매일 08:00 · 리마인드',
        nextRuns: ['2026-12-03T03:00:00.000Z'],
        status: 'paused',
      },
      { id: 'm2', kind: 'routine_cancelled', ref: 'r1' },
    ]);
  });

  it('(d) 취소 뒤 다시 r1 routine_saved → 마지막 알림 카드만 남고 취소 카드는 그대로', () => {
    const items = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          cancelled('m2', 'r1', '2026-12-02T14:05:00Z'),
          saved('m3', 'r1', '매일 12:00 · 리마인드', '2026-12-02T14:10:00Z'),
        ],
      }),
    );
    expect(items).toEqual([
      { id: 'm2', kind: 'routine_cancelled', ref: 'r1' },
      {
        id: 'm3',
        kind: 'routine_saved',
        ref: 'r1',
        description: '매일 12:00 · 리마인드',
        nextRuns: ['2026-12-03T03:00:00.000Z'],
        status: 'active',
      },
    ]);
  });

  it('(e) 사이에 말풍선이 끼어도 같은 규칙이 적용된다', () => {
    const updated = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          chat('m2', 'in', '[실사용 대화 가림]', '2026-12-02T14:01:00Z'),
          chat('m3', 'out', '12시로 바꿨어요.', '2026-12-02T14:01:05Z'),
          saved('m4', 'r1', '매일 12:00 · 리마인드', '2026-12-02T14:01:06Z'),
        ],
      }),
    );
    expect(updated.map((i) => [i.id, i.kind])).toEqual([
      ['m2', 'me'],
      ['m3', 'labre'],
      ['m4', 'routine_saved'],
    ]);

    const paused = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          chat('m2', 'in', '[실사용 대화 가림]', '2026-12-02T14:01:00Z'),
          cancelled('m3', 'r1', '2026-12-02T14:01:05Z'),
        ],
      }),
    );
    expect(paused.map((i) => [i.id, i.kind, 'status' in i ? i.status : undefined])).toEqual([
      ['m1', 'routine_saved', 'paused'],
      ['m2', 'me', undefined],
      ['m3', 'routine_cancelled', undefined],
    ]);
  });

  it('(f) 카드 모양이 틀린 행(routineCard가 null)은 말풍선으로 남고 같은 ref 카드에 영향을 주지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [
          saved('m1', 'r1', '매일 08:00 · 리마인드', '2026-12-02T14:00:00Z'),
          {
            id: 'm2',
            direction: 'out',
            body: '깨진 카드 본문',
            card: { type: 'routine_saved', ref: 'r1', description: '', next_runs: [] },
            created_at: '2026-12-02T14:05:00Z',
          },
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'routine_saved',
        ref: 'r1',
        description: '매일 08:00 · 리마인드',
        nextRuns: ['2026-12-03T03:00:00.000Z'],
        status: 'active',
      },
      { id: 'm2', kind: 'labre', text: '깨진 카드 본문' },
    ]);
  });
});

describe('dockApproval', () => {
  const ap = (id: string, taskId: string | null) =>
    ({
      id,
      kind: 'approval',
      taskId,
      approvalId: id,
      what: 'w',
      where: 'x',
      aiUse: false,
    }) as const;
  const msg = { id: 'm1', kind: 'labre', text: '네' } as const;
  it('가장 최근 대기 승인 하나를 목록에서 빼서 입력창 위로', () => {
    const items = [ap('a1', 't1'), msg, ap('a2', 't2')];
    const r = dockApproval(items);
    expect(r.docked?.id).toBe('a2');
    expect(r.list.map((i) => i.id)).toEqual(['a1', 'm1']);
  });
  it('승인이 없으면 목록 그대로, 같은 배열', () => {
    const items = [msg];
    const r = dockApproval(items);
    expect(r.docked).toBeNull();
    expect(r.list).toBe(items);
  });
  it('넘겨받기·인증번호 카드는 옮기지 않는다', () => {
    const items = [
      {
        id: 'h',
        kind: 'handoff',
        taskId: 't1',
        reason: 'r',
        stalled: false,
        finishable: false,
      } as const,
    ];
    expect(dockApproval(items).docked).toBeNull();
  });
});

describe('tabBarHidden', () => {
  it('대화 탭이 보이고 승인이 대기 중일 때만 내린다', () => {
    expect(tabBarHidden({ focused: true, approvalPending: true })).toBe(true);
    expect(tabBarHidden({ focused: false, approvalPending: true })).toBe(false);
    expect(tabBarHidden({ focused: true, approvalPending: false })).toBe(false);
  });
});

describe('taskActionsVisible', () => {
  it('그 작업의 승인이 대기 중이면 라이브 뷰·중지를 숨긴다', () => {
    expect(taskActionsVisible('t1', null)).toBe(true);
    expect(taskActionsVisible('t1', { taskId: 't1' })).toBe(false);
    expect(taskActionsVisible('t1', { taskId: 't2' })).toBe(true);
  });
  it('작업이 없는 승인이 대기 중이어도 숨긴다(어느 작업인지 모름)', () => {
    expect(taskActionsVisible('t1', { taskId: null })).toBe(false);
  });
  it('멈춘 작업(stalled)은 승인이 없어도 버튼을 숨긴다(D-295)', () => {
    expect(taskActionsVisible('t1', null, true)).toBe(false);
    expect(taskActionsVisible('t1', null, false)).toBe(true);
  });
});

describe('activeTaskId', () => {
  const NOW = Date.parse('2026-03-04T01:10:00Z');
  const t = (id: string, status: string, created_at: string) => ({
    id,
    goal: id,
    status,
    created_at,
  });
  const human = (task_id: string, over: Record<string, unknown> = {}) => ({
    id: `h-${task_id}`,
    task_id,
    tier: 'human',
    action: 'handoff',
    summary: '학생이 직접 해야 하는 단계입니다.',
    status: 'pending',
    ...over,
  });
  it('돌고 있는 작업(queued·running·waiting_approval·waiting_human) 중 가장 최근', () => {
    expect(
      activeTaskId(
        snap({
          tasks: [
            t('a', 'running', '2026-03-04T01:00:00Z'),
            t('b', 'waiting_approval', '2026-03-04T02:00:00Z'),
            t('c', 'done', '2026-03-04T03:00:00Z'),
          ],
        }),
        NOW,
      ),
    ).toBe('b');
    expect(activeTaskId(snap({ tasks: [t('q', 'queued', '2026-03-04T01:00:00Z')] }), NOW)).toBe(
      'q',
    );
    expect(
      activeTaskId(snap({ tasks: [t('h', 'waiting_human', '2026-03-04T01:00:00Z')] }), NOW),
    ).toBe('h');
  });
  it('살아 있는 넘겨받기는 칩 대상에 남는다(D-295)', () => {
    expect(
      activeTaskId(
        snap({
          tasks: [t('h', 'waiting_human', '2026-03-04T01:00:00Z')],
          approvals: [human('h', { phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
        }),
        NOW,
      ),
    ).toBe('h');
    expect(
      activeTaskId(
        snap({
          tasks: [t('h', 'waiting_human', '2026-03-04T01:00:00Z')],
          approvals: [human('h', { phase: 'controlling', deadline_at: null })],
        }),
        NOW,
      ),
    ).toBe('h');
  });
  it('멈춘 작업은 칩 대상에서 빼고, 다른 작업이 돌고 있으면 그 작업을 가리킨다(D-295)', () => {
    expect(
      activeTaskId(
        snap({
          tasks: [t('s', 'waiting_human', '2026-03-04T01:00:00Z')],
          approvals: [human('s', { phase: 'parked', deadline_at: '2026-03-04T01:08:00Z' })],
        }),
        NOW,
      ),
    ).toBeNull();
    expect(
      activeTaskId(
        snap({
          tasks: [
            t('r', 'running', '2026-03-04T01:00:00Z'),
            t('s', 'waiting_human', '2026-03-04T01:05:00Z'),
          ],
          approvals: [human('s', { phase: 'parked', deadline_at: '2026-03-04T01:08:00Z' })],
        }),
        NOW,
      ),
    ).toBe('r');
  });
  it('끝났거나 멈춘 작업뿐이면 없다', () => {
    expect(
      activeTaskId(
        snap({
          tasks: [
            t('a', 'done', '2026-03-04T01:00:00Z'),
            t('b', 'failed', '2026-03-04T01:00:00Z'),
            t('c', 'cancelled', '2026-03-04T01:00:00Z'),
          ],
        }),
        NOW,
      ),
    ).toBeNull();
    expect(activeTaskId(snap(), NOW)).toBeNull();
  });
});

describe('넘겨받기 화면 상태(D-262)', () => {
  const NOW = Date.parse('2026-03-04T01:10:00Z');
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
    summary: '학생이 직접 해야 하는 단계입니다.',
    status: 'pending',
    ...over,
  });
  const handoffOf = (s: ChatSnapshot) =>
    buildLive(s, NOW).find((i) => i.kind === 'handoff') as Extract<
      ReturnType<typeof buildLive>[number],
      { kind: 'handoff' }
    >;
  const taskOf = (s: ChatSnapshot) =>
    buildLive(s, NOW).find((i) => i.kind === 'task') as Extract<
      ReturnType<typeof buildLive>[number],
      { kind: 'task' }
    >;

  it('진짜 손이 필요한 단계 + 살아 있는 세션이면 직접 필요(멈춤 아님)와 라이브 뷰', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
    });
    expect(handoffOf(s).stalled).toBe(false);
    expect(taskOf(s)).toMatchObject({ live: true, stalled: false });
    expect(taskRunning(s, 't1', NOW)).toBe(true);
  });
  it('D-279: 살아 있고 작업이 waiting_human이면 다 했어요를 보일 수 있다, 멈춤이면 아니다', () => {
    const live = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
    });
    expect(handoffOf(live).finishable).toBe(true);
    const parked = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'parked', deadline_at: '2026-03-04T01:08:00Z' })],
    });
    expect(handoffOf(parked).finishable).toBe(false);
    const noTask = snap({
      tasks: [],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
    });
    expect(handoffOf(noTask).finishable).toBe(false);
  });
  it('학생이 먼저 넘겨받아 deadline_at이 없는 조작 중도 살아 있다', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'controlling', deadline_at: null })],
    });
    expect(handoffOf(s).stalled).toBe(false);
  });
  it('Realtime 행처럼 evidence 통째로 와도 읽는다', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ evidence: { phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' } })],
    });
    expect(handoffOf(s).stalled).toBe(false);
  });
  it('시간이 지나 대기 상태(parked)면 멈춤, 라이브 뷰 없음, 진행 중 아님', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'parked', deadline_at: '2026-03-04T01:08:00Z' })],
    });
    expect(handoffOf(s).stalled).toBe(true);
    expect(taskOf(s)).toMatchObject({ live: false, stalled: true });
    expect(taskRunning(s, 't1', NOW)).toBe(false);
  });
  it('워커가 아직 parked로 안 옮겼어도 deadline_at이 지났으면 멈춤', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:09:59Z' })],
    });
    expect(handoffOf(s).stalled).toBe(true);
  });
  it('구분할 값이 없으면 세션 없음으로 본다', () => {
    const s = snap({ tasks: [task('waiting_human')], approvals: [human()] });
    expect(handoffOf(s).stalled).toBe(true);
  });
  it('작업이 waiting_human이 아니면 화면이 없다', () => {
    const s = snap({
      tasks: [task('running')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
    });
    expect(handoffOf(s).stalled).toBe(true);
  });
  it('넘겨받기가 없는 진행 중 작업은 멈춤도 화면도 아니고 진행 중', () => {
    const s = snap({ tasks: [task('running')] });
    expect(taskScreen(s, 't1', NOW)).toEqual({ live: false, stalled: false });
    expect(taskRunning(s, 't1', NOW)).toBe(true);
  });
  it('인증번호·간편인증 카드는 넘겨받기 화면 판단에 넣지 않는다', () => {
    const s = snap({ tasks: [task('waiting_human')], approvals: [human({ action: 'otp' })] });
    expect(taskScreen(s, 't1', NOW)).toEqual({ live: false, stalled: false });
  });
  it('끝난 작업은 진행 중이 아니다', () => {
    expect(taskRunning(snap({ tasks: [task('done')] }), 't1', NOW)).toBe(false);
    expect(taskRunning(snap(), 't1', NOW)).toBe(false);
  });
  it('작업 카드 한 줄 상태(D-295: 멈춘 작업은 null이라 아래 넘겨받기 카드 한 곳에서만 멈춤 안내)', () => {
    expect(taskStatusLine(false)).toBe('작업하고 있어요');
    expect(taskStatusLine(true)).toBeNull();
  });
  it('살아 있는 넘겨받기가 있으면 한 줄이 학생 차례를 말한다', () => {
    expect(taskStatusLine(false, true)).toBe('직접 해 주실 차례예요');
    expect(taskStatusLine(true, true)).toBeNull();
  });
});

describe('QA 장면(D-262)', () => {
  const fixture = (name: string) =>
    readQaChatFixture((k) => (k === 'qaChatFixture' ? name : undefined))!;
  it('handoffStalled: 시간 초과로 멈춘 작업은 칩·중지 버튼 없이 멈춤 안내가 한 번만 나온다(D-295)', () => {
    const s = fixture('handoffStalled');
    const items = buildLive(s);
    const handoff = items.find((i) => i.kind === 'handoff') as Extract<
      (typeof items)[number],
      { kind: 'handoff' }
    >;
    const task = items.find((i) => i.kind === 'task') as Extract<
      (typeof items)[number],
      { kind: 'task' }
    >;
    expect(handoff).toMatchObject({ stalled: true });
    expect(task).toMatchObject({ live: false, stalled: true });
    expect(activeTaskId(s)).toBeNull();
    const taskView = taskCardView({
      line: taskStatusLine(task.stalled),
      actions: taskActionsVisible(task.taskId, null),
      hasOpenLive: task.live,
      hasStop: true,
    });
    expect(taskView).toEqual({ line: null, showOpenLive: false, showStop: false });
    const handoffView = handoffCopy(handoff.reason, handoff.stalled);
    const stallCards = [taskView.line, handoffView.title].filter((t) =>
      Boolean(t && t.includes('멈')),
    );
    expect(stallCards).toHaveLength(1);
    expect(stallCards[0]).toBe('작업이 중간에 멈췄어요.');
  });
  it('handoff: 살아 있는 넘겨받기는 직접 필요 카드의 라이브 뷰 버튼 하나만 두고, 진행 카드는 학생 차례를 말한다', () => {
    const s = fixture('handoff');
    const items = buildLive(s);
    const task = items.find((i) => i.kind === 'task') as Extract<
      (typeof items)[number],
      { kind: 'task' }
    >;
    expect(items.find((i) => i.kind === 'handoff')).toMatchObject({ stalled: false });
    expect(task).toMatchObject({ live: true, stalled: false });
    expect(activeTaskId(s)).toBe('t1');
    expect(
      taskCardView({
        line: taskStatusLine(task.stalled, task.live),
        actions: taskActionsVisible(task.taskId, null),
        hasOpenLive: task.live,
        handoffLive: task.live,
        hasStop: true,
      }),
    ).toEqual({ line: '직접 해 주실 차례예요', showOpenLive: false, showStop: true });
  });
});

describe('buildLive 수업 정리 카드(D-220)', () => {
  const RID = '<가림:uuid-1>';
  const msg = (id: string, card_ref: string | null, body = '회로이론 수업 정리가 끝났어요.') => ({
    id,
    direction: 'out',
    body,
    card: null,
    card_ref,
    created_at: '2026-03-04T02:50:00Z',
  });
  it('card_ref lecture:<녹음 id> 메시지는 말풍선 아래에 작은 카드가 붙는다', () => {
    const items = buildLive(snap({ messages: [msg('m1', `lecture:${RID}`)] }));
    expect(items).toEqual([
      { id: 'm1', kind: 'labre', text: '회로이론 수업 정리가 끝났어요.' },
      { id: 'lecture-m1', kind: 'lecture', recordingId: RID },
    ]);
  });
  it('뒤따르는 메시지보다 카드가 먼저다', () => {
    const items = buildLive(
      snap({
        messages: [
          msg('m1', `lecture:${RID}`),
          { ...msg('m2', null, '다음 말'), created_at: '2026-03-04T02:50:01Z' },
        ],
      }),
    );
    expect(items.map((i) => i.id)).toEqual(['m1', 'lecture-m1', 'm2']);
  });
  it('녹음 id 꼴이 아니면 카드 없이 말풍선만', () => {
    for (const ref of ['lecture:', 'lecture:../x', 'lecture:ABC', `lecture:${RID}/x`, 'lecture']) {
      const items = buildLive(snap({ messages: [msg('m1', ref)] }));
      expect(items.map((i) => i.kind)).toEqual(['labre']);
    }
  });
});

describe('buildLive 학교 계정 연결 카드(D-317)', () => {
  const NOW = Date.parse('2026-12-03T12:00:00Z');
  const CID1 = '11111111-1111-4111-8111-111111111111';
  const CID2 = '22222222-2222-4222-8222-222222222222';
  const FUTURE = '2026-12-04T12:00:00Z';
  const PAST = '2026-12-03T11:59:59Z';

  const cardRow = (
    id: string,
    cardId: string,
    at: string,
    over: {
      expires_at?: string;
      variant?: 'connect' | 'fix_item';
      card?: unknown;
      card_ref?: string | null;
      body?: string | null;
    } = {},
  ) => ({
    id,
    direction: 'out',
    body: over.body !== undefined ? over.body : schoolLoginCardBody('hanyang'),
    card_ref: over.card_ref !== undefined ? over.card_ref : schoolLoginCardRef(cardId),
    card:
      over.card !== undefined
        ? over.card
        : {
            type: 'school_login',
            site: 'hanyang',
            card_id: cardId,
            expires_at: over.expires_at ?? FUTURE,
            ...(over.variant ? { variant: over.variant } : {}),
          },
    created_at: at,
  });

  const resultRow = (
    id: string,
    cardId: string,
    result: 'saved' | 'cancelled',
    at: string,
    over: { direction?: string; card?: unknown } = {},
  ) => ({
    id,
    direction: over.direction ?? 'in',
    body: schoolLoginResultBody(result),
    card_ref: schoolLoginResultRef(cardId),
    card:
      over.card !== undefined
        ? over.card
        : { type: 'school_login_result', card_id: cardId, result },
    created_at: at,
  });

  it('유효한 카드 행은 school_login 항목으로 바꾼다(variant 기본 connect, fix_item 유지)', () => {
    const items = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          cardRow('m2', CID2, '2026-12-03T11:05:00Z', { variant: 'fix_item' }),
        ],
      }),
      NOW,
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'school_login',
        site: 'hanyang',
        cardId: CID1,
        expiresAt: FUTURE,
        variant: 'connect',
        state: 'superseded',
      },
      {
        id: 'm2',
        kind: 'school_login',
        site: 'hanyang',
        cardId: CID2,
        expiresAt: FUTURE,
        variant: 'fix_item',
        state: 'active',
      },
    ]);
  });

  it('모양이 틀린 카드 행은 글 말풍선으로 남고 기존 카드 상태에 영향을 주지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          cardRow('m2', CID2, '2026-12-03T11:01:00Z', {
            card: { type: 'school_login', site: 'unknown', card_id: CID2, expires_at: FUTURE },
            body: '사이트 틀림',
          }),
          cardRow('m3', CID2, '2026-12-03T11:02:00Z', {
            card: {
              type: 'school_login',
              site: 'hanyang',
              card_id: CID2,
              expires_at: FUTURE,
              origin: 'https://evil.example',
            },
            body: '모르는 칸',
          }),
          cardRow('m4', CID2, '2026-12-03T11:03:00Z', {
            card: { type: 'school_login', site: 'hanyang', card_id: CID1, expires_at: FUTURE },
            body: 'ref와 id 불일치',
          }),
          cardRow('m5', CID2, '2026-12-03T11:04:00Z', {
            card_ref: 'school_login:not-a-uuid',
            body: '잘못된 ref',
          }),
        ],
      }),
      NOW,
    );
    expect(items[0]).toMatchObject({ id: 'm1', kind: 'school_login', state: 'active' });
    expect(items.slice(1).map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['labre', '사이트 틀림'],
      ['labre', '모르는 칸'],
      ['labre', 'ref와 id 불일치'],
      ['labre', '잘못된 ref'],
    ]);
  });

  it('상태 다섯 가지(active·done·dismissed·expired·superseded)를 도출한다', () => {
    const active = buildLive(
      snap({ messages: [cardRow('m1', CID1, '2026-12-03T11:00:00Z')], schoolAccount: 'none' }),
      NOW,
    );
    expect(active).toMatchObject([{ kind: 'school_login', state: 'active' }]);

    const doneByResult = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          resultRow('r1', CID1, 'saved', '2026-12-03T11:01:00Z'),
        ],
      }),
      NOW,
    );
    expect(doneByResult).toMatchObject([{ id: 'm1', kind: 'school_login', state: 'done' }]);

    const dismissed = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          resultRow('r1', CID1, 'cancelled', '2026-12-03T11:01:00Z'),
        ],
      }),
      NOW,
    );
    expect(dismissed).toMatchObject([{ id: 'm1', kind: 'school_login', state: 'dismissed' }]);

    const expired = buildLive(
      snap({
        messages: [cardRow('m1', CID1, '2026-12-03T11:00:00Z', { expires_at: PAST })],
      }),
      NOW,
    );
    expect(expired).toMatchObject([{ id: 'm1', kind: 'school_login', state: 'expired' }]);

    const superseded = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          cardRow('m2', CID2, '2026-12-03T11:05:00Z'),
        ],
      }),
      NOW,
    );
    expect(superseded.map((i) => (i.kind === 'school_login' ? [i.id, i.state] : []))).toEqual([
      ['m1', 'superseded'],
      ['m2', 'active'],
    ]);
  });

  it('schoolAccount가 connected면 결과 행 없이도 done이다', () => {
    const items = buildLive(
      snap({
        messages: [cardRow('m1', CID1, '2026-12-03T11:00:00Z')],
        schoolAccount: 'connected',
      }),
      NOW,
    );
    expect(items).toMatchObject([{ id: 'm1', kind: 'school_login', state: 'done' }]);
  });

  it('결과 행(school_login_result, direction in)은 말풍선 목록에 나오지 않고, 카드가 없어도 죽지 않는다', () => {
    const withCard = buildLive(
      snap({
        messages: [
          cardRow('m1', CID1, '2026-12-03T11:00:00Z'),
          resultRow('r1', CID1, 'saved', '2026-12-03T11:01:00Z'),
          resultRow('r2', CID2, 'cancelled', '2026-12-03T11:02:00Z'),
        ],
      }),
      NOW,
    );
    expect(withCard.map((i) => i.id)).toEqual(['m1']);
    expect(withCard.some((i) => i.kind === 'me')).toBe(false);

    const orphanOnly = buildLive(
      snap({
        messages: [
          resultRow('r1', CID1, 'saved', '2026-12-03T11:01:00Z'),
          {
            id: 'm2',
            direction: 'in',
            body: '마감 알려줘',
            card: null,
            created_at: '2026-12-03T11:02:00Z',
          },
        ],
      }),
      NOW,
    );
    expect(orphanOnly).toEqual([{ id: 'm2', kind: 'me', text: '마감 알려줘', read: false }]);
  });
});
