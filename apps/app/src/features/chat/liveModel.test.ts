import { describe, expect, it } from 'vitest';
import {
  applyChatChange,
  buildLive,
  focusTarget,
  isTyping,
  mergeRow,
  nextOfferExpiry,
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
import { studentDeadlineCardRef } from '../../../../../packages/shared/src/schema/student-deadline-card';
import {
  schoolLoginCardBody,
  schoolLoginResultBody,
} from '../../../../../packages/shared/src/templates/school-login';
import { deadlineListText } from '../../../../../packages/shared/src/templates/answers';
import type { WorkStepRow } from '../../data/supabase/workSteps';
import { reuseItems } from './chatMotion';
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
            // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) 카드가 생긴다
            phase: 'requested',
            deadline_at: null,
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
    // D-639: 결과 카드 비표시
    expect(items).toEqual([]);
  });
  it('인증번호와 간편인증 행은 라이브 뷰 카드가 아니라 채팅 카드가 된다', () => {
    const row = (id: string, action: string) => ({
      id,
      task_id: 't1',
      tier: 'human',
      action,
      summary: '요청',
      status: 'pending',
      // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) handoff 카드가 생긴다
      phase: 'requested',
      deadline_at: null,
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
      // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) handoff 카드가 생긴다
      phase: 'requested',
      deadline_at: null,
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
    // D-639: 결과 카드 비표시
    expect(items).toEqual([]);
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
    // D-639: 결과 카드 비표시
    expect(items).toEqual([]);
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
    // D-639: 결과 카드 비표시(실패 줄도 없다)
    expect(loose.map((i) => i.id)).toEqual(['m1']);
  });
  it('어시스턴트가 쓴 글(보고 행·답변)은 Markdown, 작업 제목으로 만든 템플릿 문구는 plain이다(D-38)', () => {
    const goal = '**장학** 신청';
    const mk = (status: string) =>
      buildLive(snap({ tasks: [{ id: 't1', goal, status, created_at: '2026-03-04T01:00:00Z' }] }));
    // D-639: 결과 카드 비표시
    expect(mk('done')).toEqual([]);
    expect(mk('failed')).toEqual([]);
    expect(mk('cancelled')[0]).toMatchObject({ kind: 'labre', plain: true });
    const row = (id: string, card_ref: string | null) => ({
      id,
      direction: 'out',
      body: '**결석은 없습니다.**',
      card: null,
      card_ref,
      created_at: '2026-03-04T01:00:09Z',
    });
    const report = buildLive(
      snap({
        tasks: [{ id: 't1', goal, status: 'done', created_at: '2026-03-04T01:00:00Z' }],
        messages: [row('m1', 'result:t1')],
      }),
    );
    // D-639: 결과 카드 비표시
    expect(report).toEqual([]);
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
  it('끝난 작업과 실패 작업은 줄이 없고 취소만 문장(D-639)', () => {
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
    // D-639: 결과 카드 비표시
    expect(items.map((i) => i.kind)).toEqual(['labre']);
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
            // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) 카드가 생긴다
            phase: 'requested',
            deadline_at: null,
          },
          {
            id: 'a3',
            task_id: 't3',
            tier: 'human',
            action: 'captcha',
            summary: '직접 필요',
            status: 'pending',
            phase: 'requested',
            deadline_at: null,
          },
        ],
        messages: [msg('m1', 'in', '새로 보낸 말', '2026-03-04T02:00:00Z')],
      }),
    );
    expect(ids(items).at(-1)).toBe('m1');
    // D-639: 결과 카드 비표시
    expect(items.map((i) => i.kind)).toEqual(['task', 'handoff', 'task', 'handoff', 'me']);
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
    // D-639: 결과 카드 비표시
    expect(ids(items)).toEqual(['m1']);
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
            // 넘겨받기 카드 v2: 화면이 살아 있어야(phase) 카드가 생긴다
            phase: 'requested',
            deadline_at: null,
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

describe('applyChatChange (D-538)', () => {
  const U = '11111111-1111-4111-8111-111111111111';
  const step = (id: number, kind = 'tool_call') => ({
    id,
    at: '2026-12-07T01:00:00Z',
    work_ref: `m:${U}`,
    turn_id: U,
    step_no: id,
    kind,
    source_kind: 'student',
  });
  const base = (): ChatSnapshot => ({
    messages: [{ id: 'm1', direction: 'in', body: 'a', card: null, created_at: 't' }],
    tasks: [],
    approvals: [],
    typingUntil: null,
  });
  it('messages 행은 mergeRow와 같은 결과다', () => {
    const s = base();
    const row = { id: 'm2', direction: 'out', body: 'b', card: null, created_at: 't2' };
    expect(applyChatChange(s, { table: 'messages', type: 'INSERT', record: row }).messages).toEqual(
      mergeRow(s.messages, row as never),
    );
    const upd = { ...s.messages[0]!, body: 'z' };
    expect(applyChatChange(s, { table: 'messages', type: 'UPDATE', record: upd }).messages).toEqual(
      [upd],
    );
  });
  it('tasks·approvals 행도 id로 합친다', () => {
    const s = applyChatChange(base(), {
      table: 'tasks',
      type: 'INSERT',
      record: { id: 't1', status: 'running' },
    });
    expect(s.tasks).toEqual([{ id: 't1', status: 'running' }]);
    const a = applyChatChange(s, { table: 'approvals', type: 'INSERT', record: { id: 'a1' } });
    expect(a.approvals).toEqual([{ id: 'a1' }]);
  });
  it('conversation_state는 typingUntil만 바꾼다', () => {
    const s = applyChatChange(base(), {
      table: 'conversation_state',
      type: 'UPDATE',
      record: { typing_until: '2026-12-07T01:00:40Z' },
    });
    expect(s.typingUntil).toBe('2026-12-07T01:00:40Z');
    expect(s.workSteps).toBeUndefined();
  });
  it('work_steps INSERT는 더하고 같은 id UPDATE는 바꾼다', () => {
    const s1 = applyChatChange(base(), { table: 'work_steps', type: 'INSERT', record: step(1) });
    expect(s1.workSteps?.map((r) => r.id)).toEqual([1]);
    const s2 = applyChatChange(s1, {
      table: 'work_steps',
      type: 'UPDATE',
      record: step(1, 'done'),
    });
    expect(s2.workSteps).toHaveLength(1);
    expect(s2.workSteps![0]!.kind).toBe('done');
    expect(s2.messages).toBe(s1.messages);
  });
  it('알 수 없는 kind의 work_steps 행은 버려진다', () => {
    const s = applyChatChange(base(), {
      table: 'work_steps',
      type: 'INSERT',
      record: step(2, 'mystery'),
    });
    expect(s.workSteps).toEqual([]);
  });
  it('모르는 표의 행은 상태를 바꾸지 않는다', () => {
    const s = base();
    expect(applyChatChange(s, { table: 'nope', type: 'INSERT', record: { id: 'x' } })).toBe(s);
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
        phase: 'requested',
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
    expect(handoffOf(s)).toMatchObject({ phase: 'requested' });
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
    // 넘겨받기 카드 v2: 멈춘(parked) 넘겨받기는 항목 자체가 없다
    expect(handoffOf(parked)).toBeUndefined();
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
    expect(handoffOf(s)).toMatchObject({ phase: 'controlling' });
  });
  it('Realtime 행처럼 evidence 통째로 와도 읽는다', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ evidence: { phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' } })],
    });
    expect(handoffOf(s)).toMatchObject({ phase: 'requested' });
  });
  it('시간이 지나 대기 상태(parked)면 넘겨받기 항목 없음, 라이브 뷰 없음, 진행 중 아님', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'parked', deadline_at: '2026-03-04T01:08:00Z' })],
    });
    // 넘겨받기 카드 v2: stalled 항목이 없다
    expect(handoffOf(s)).toBeUndefined();
    expect(taskOf(s)).toMatchObject({ live: false, stalled: true });
    expect(taskRunning(s, 't1', NOW)).toBe(false);
  });
  it('워커가 아직 parked로 안 옮겼어도 deadline_at이 지났으면 항목 없음', () => {
    const s = snap({
      tasks: [task('waiting_human')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:09:59Z' })],
    });
    // 넘겨받기 카드 v2
    expect(handoffOf(s)).toBeUndefined();
    expect(taskOf(s)).toMatchObject({ live: false, stalled: true });
  });
  it('구분할 값이 없으면 세션 없음으로 보고 항목이 없다', () => {
    const s = snap({ tasks: [task('waiting_human')], approvals: [human()] });
    // 넘겨받기 카드 v2
    expect(handoffOf(s)).toBeUndefined();
    expect(taskOf(s)).toMatchObject({ live: false, stalled: true });
  });
  it('작업이 waiting_human이 아니면 화면이 없어 항목도 없다', () => {
    const s = snap({
      tasks: [task('running')],
      approvals: [human({ phase: 'requested', deadline_at: '2026-03-04T01:12:00Z' })],
    });
    // 넘겨받기 카드 v2
    expect(handoffOf(s)).toBeUndefined();
    expect(taskOf(s)).toMatchObject({ live: false, stalled: true });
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
  it('handoffStalled: 시간 초과로 멈춘 작업은 넘겨받기 카드가 그려지지 않고 칩·중지 버튼·상태 줄도 없다(넘겨받기 카드 v2)', () => {
    const s = fixture('handoffStalled');
    const items = buildLive(s);
    const task = items.find((i) => i.kind === 'task') as Extract<
      (typeof items)[number],
      { kind: 'task' }
    >;
    // 넘겨받기 카드 v2: 멈춘 넘겨받기는 항목이 없다
    expect(items.some((i) => i.kind === 'handoff')).toBe(false);
    expect(task).toMatchObject({ live: false, stalled: true });
    expect(activeTaskId(s)).toBeNull();
    const taskView = taskCardView({
      line: taskStatusLine(task.stalled),
      actions: taskActionsVisible(task.taskId, null),
      hasOpenLive: task.live,
      hasStop: true,
    });
    expect(taskView).toEqual({ line: null, showOpenLive: false, showStop: false });
    expect(handoffCopy('학생이 직접 해야 하는 단계입니다.', 'stalled')).toBeNull();
  });
  it('handoff: 살아 있는 넘겨받기는 넘겨받기 카드(phase requested)의 라이브 뷰 행 하나만 두고, 진행 카드는 학생 차례를 말한다', () => {
    const s = fixture('handoff');
    const items = buildLive(s);
    const task = items.find((i) => i.kind === 'task') as Extract<
      (typeof items)[number],
      { kind: 'task' }
    >;
    // 넘겨받기 카드 v2
    expect(items.find((i) => i.kind === 'handoff')).toMatchObject({
      phase: 'requested',
      finishable: true,
    });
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
  it('handoffControlling: 같은 작업, 학생이 직접 하는 중(phase controlling)이라 캡슐 카드가 나온다(넘겨받기 카드 v2)', () => {
    const s = fixture('handoffControlling');
    const items = buildLive(s);
    expect(items.find((i) => i.kind === 'handoff')).toMatchObject({
      taskId: 't1',
      phase: 'controlling',
      finishable: true,
    });
    expect(items.find((i) => i.kind === 'task')).toMatchObject({ live: true, stalled: false });
    expect(activeTaskId(s)).toBe('t1');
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

  describe('사이트별 카드(D-621)', () => {
    const CID3 = '33333333-3333-4333-8333-333333333333';
    const siteCard = (
      id: string,
      cardId: string,
      at: string,
      card: Record<string, unknown>,
      over: { expires_at?: string } = {},
    ) =>
      cardRow(id, cardId, at, {
        card: {
          type: 'school_login',
          card_id: cardId,
          expires_at: over.expires_at ?? FUTURE,
          ...card,
        },
      });
    const states = (items: ReturnType<typeof buildLive>) =>
      items.map((i) => (i.kind === 'school_login' ? [i.id, i.state] : [i.id, i.kind]));

    it('네이버 카드는 active로 카드가 되고 site를 싣는다', () => {
      const items = buildLive(
        snap({ messages: [siteCard('m1', CID1, '2026-12-03T11:00:00Z', { site: 'naver' })] }),
        NOW,
      );
      expect(items).toEqual([
        {
          id: 'm1',
          kind: 'school_login',
          site: 'naver',
          cardId: CID1,
          expiresAt: FUTURE,
          variant: 'connect',
          state: 'active',
        },
      ]);
    });

    it('네이버가 연결돼 있으면 네이버 카드는 done이고 한양대 카드는 그대로 active다', () => {
      const messages = [
        siteCard('m1', CID1, '2026-12-03T11:00:00Z', { site: 'naver' }),
        siteCard('m2', CID2, '2026-12-03T11:01:00Z', { site: 'hanyang' }),
      ];
      expect(states(buildLive(snap({ messages, connectedSites: ['naver'] }), NOW))).toEqual([
        ['m1', 'done'],
        ['m2', 'active'],
      ]);
      expect(states(buildLive(snap({ messages, connectedSites: [] }), NOW))).toEqual([
        ['m1', 'active'],
        ['m2', 'active'],
      ]);
    });

    it('옛 schoolAccount connected는 한양대 카드만 접고 네이버 카드는 건드리지 않는다', () => {
      const messages = [
        siteCard('m1', CID1, '2026-12-03T11:00:00Z', { site: 'naver' }),
        siteCard('m2', CID2, '2026-12-03T11:01:00Z', { site: 'hanyang' }),
      ];
      expect(states(buildLive(snap({ messages, schoolAccount: 'connected' }), NOW))).toEqual([
        ['m1', 'active'],
        ['m2', 'done'],
      ]);
    });

    it('한양대 카드와 네이버 카드는 서로 대체하지 않고, 같은 사이트의 앞 카드만 superseded다', () => {
      const messages = [
        siteCard('m1', CID1, '2026-12-03T11:00:00Z', { site: 'hanyang' }),
        siteCard('m2', CID2, '2026-12-03T11:01:00Z', { site: 'naver' }),
        siteCard('m3', CID3, '2026-12-03T11:02:00Z', { site: 'naver' }),
      ];
      expect(states(buildLive(snap({ messages }), NOW))).toEqual([
        ['m1', 'active'],
        ['m2', 'superseded'],
        ['m3', 'active'],
      ]);
    });

    it('직접 넣은 주소 카드는 origin과 by를 싣고 origin 문자열로 연결 여부·대체를 가른다', () => {
      const dbpia = { site: 'custom', origin: 'https://dbpia.co.kr', by: 'student' };
      const other = { site: 'custom', origin: 'https://riss.kr' };
      const messages = [
        siteCard('m1', CID1, '2026-12-03T11:00:00Z', dbpia),
        siteCard('m2', CID2, '2026-12-03T11:01:00Z', other),
      ];
      const items = buildLive(snap({ messages }), NOW);
      expect(items[0]).toEqual({
        id: 'm1',
        kind: 'school_login',
        site: 'custom',
        origin: 'https://dbpia.co.kr',
        by: 'student',
        cardId: CID1,
        expiresAt: FUTURE,
        variant: 'connect',
        state: 'active',
      });
      expect(states(items)).toEqual([
        ['m1', 'active'],
        ['m2', 'active'],
      ]);
      expect(
        states(buildLive(snap({ messages, connectedSites: ['https://dbpia.co.kr'] }), NOW)),
      ).toEqual([
        ['m1', 'done'],
        ['m2', 'active'],
      ]);
      // 목록 키 'custom'은 주소가 아니라서 연결 여부로 쓰이지 않는다
      expect(states(buildLive(snap({ messages, connectedSites: ['custom'] }), NOW))).toEqual([
        ['m1', 'active'],
        ['m2', 'active'],
      ]);
      const sameOrigin = [
        siteCard('m1', CID1, '2026-12-03T11:00:00Z', dbpia),
        siteCard('m2', CID2, '2026-12-03T11:01:00Z', dbpia),
      ];
      expect(states(buildLive(snap({ messages: sameOrigin }), NOW))).toEqual([
        ['m1', 'superseded'],
        ['m2', 'active'],
      ]);
    });

    it('fix_password 카드는 연결돼 있어도 접지 않고 결과 행 saved로만 접는다', () => {
      const card = siteCard('m1', CID1, '2026-12-03T11:00:00Z', {
        site: 'hanyang',
        variant: 'fix_password',
      });
      const open = buildLive(
        snap({ messages: [card], schoolAccount: 'connected', connectedSites: ['hanyang'] }),
        NOW,
      );
      expect(open).toMatchObject([
        { kind: 'school_login', variant: 'fix_password', state: 'active' },
      ]);
      const saved = buildLive(
        snap({
          messages: [card, resultRow('r1', CID1, 'saved', '2026-12-03T11:02:00Z')],
          schoolAccount: 'connected',
        }),
        NOW,
      );
      expect(saved).toMatchObject([{ id: 'm1', state: 'done' }]);
    });

    it('custom인데 origin이 없거나 목록 사이트인데 origin이 있으면 지금처럼 글 말풍선이다', () => {
      const items = buildLive(
        snap({
          messages: [
            siteCard('m1', CID1, '2026-12-03T11:00:00Z', { site: 'custom' }),
            siteCard('m2', CID2, '2026-12-03T11:01:00Z', {
              site: 'naver',
              origin: 'https://nid.naver.com',
            }),
          ],
        }),
        NOW,
      );
      expect(items.map((i) => i.kind)).toEqual(['labre', 'labre']);
    });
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

describe('buildLive 마감 목록 카드(D-491)', () => {
  const NOW = new Date('2026-12-08T01:00:00Z');
  const BODY = deadlineListText({
    view: 'by_due',
    items: [
      {
        title: '회로이론 과제 3',
        course: '회로이론',
        due_at: '2026-12-08T14:59:00Z',
        url: 'https://learning.hanyang.ac.kr/courses/10/assignments/20',
      },
      {
        title: '전자기학 보고서 2',
        course: '전자기학',
        due_at: '2026-12-09T14:59:00Z',
      },
    ],
    staleMinutes: 5,
    now: NOW,
  }).text;

  it('card_ref deadlines:... out 행은 deadlines 항목이 된다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'in',
            body: '이번 주 마감 알려줘',
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:00Z',
            read_at: '2026-12-08T01:00:01Z',
          },
          {
            id: 'm2',
            direction: 'out',
            body: BODY,
            card: null,
            card_ref: 'deadlines:2026-12-08:2026-12-14:이번 주',
            created_at: '2026-12-08T01:00:05Z',
          },
        ],
      }),
    );

    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['m1', 'me'],
      ['m2', 'deadlines'],
    ]);
    expect(items[0]).toMatchObject({ kind: 'me', read: true });
    expect(items[1]).toMatchObject({
      id: 'm2',
      kind: 'deadlines',
      footer: ['5분 전에 받아 둔 목록이에요.'],
      period: '이번 주',
    });
    if (items[1]?.kind === 'deadlines') {
      expect(items[1].sections.map((s) => [s.key, s.items.length])).toEqual([
        ['today', 1],
        ['tomorrow', 1],
      ]);
    }
  });

  it('card_ref가 없거나 direction이 in이면 같은 글도 말풍선으로 남는다', () => {
    const noRef = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: BODY,
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:05Z',
          },
        ],
      }),
    );
    expect(noRef).toEqual([{ id: 'm1', kind: 'labre', text: BODY }]);

    const inbound = buildLive(
      snap({
        messages: [
          {
            id: 'm2',
            direction: 'in',
            body: BODY,
            card: null,
            card_ref: 'deadlines:2026-12-08:2026-12-14:이번 주',
            created_at: '2026-12-08T01:00:05Z',
          },
        ],
      }),
    );
    expect(inbound).toEqual([{ id: 'm2', kind: 'me', text: BODY, read: false }]);
  });

  it('card_ref가 deadlines:여도 읽지 못하는 글이면 말풍선으로 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '이번 주 마감은 없어요.',
            card: null,
            card_ref: 'deadlines:2026-12-08:2026-12-14:이번 주',
            created_at: '2026-12-08T01:00:05Z',
          },
        ],
      }),
    );
    expect(items).toEqual([{ id: 'm1', kind: 'labre', text: '이번 주 마감은 없어요.' }]);
  });

  it('앞뒤 Labre 말풍선(groupBubbles)은 deadlines 카드와 묶이지 않고 각각 말풍선으로 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '이번 주 마감 2건이에요.',
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:05.000Z',
          },
          {
            id: 'm2',
            direction: 'out',
            body: BODY,
            card: null,
            card_ref: 'deadlines:2026-12-08:2026-12-14:이번 주',
            created_at: '2026-12-08T01:00:05.200Z',
          },
          {
            id: 'm3',
            direction: 'out',
            body: '오늘 마감을 먼저 챙기세요.',
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:05.400Z',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['m1', 'labre'],
      ['m2', 'deadlines'],
      ['m3', 'labre'],
    ]);
  });

  it('QA 고정 대화(deadlineCard)는 deadlines 카드 항목을 만든다', () => {
    const s = readQaChatFixture((k) => (k === 'qaChatFixture' ? 'deadlineCard' : undefined));
    expect(s).not.toBeNull();
    const items = buildLive(s!);
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['dc1', 'me'],
      ['dc2', 'labre'],
      ['dc3', 'deadlines'],
    ]);
    const card = items[2];
    expect(card?.kind).toBe('deadlines');
    if (card?.kind === 'deadlines') {
      expect(card.sections.map((sec) => sec.key)).toEqual([
        'overdue',
        'today',
        'tomorrow',
        'later',
      ]);
      expect(card.footer).toEqual(['외 2건', '3분 전에 받아 둔 목록이에요.']);
    }
  });
});

describe('buildLive 알림 제안 카드(D-492)', () => {
  const NOW = Date.parse('2026-12-08T01:00:00Z');
  const FUTURE = '2026-12-08T01:30:00Z';
  const PAST = '2026-12-08T00:59:59Z';
  const BODY = '12/10(목) 08:00에 "회로이론 퀴즈" 알려 드릴까요?';

  const offerRow = (
    id: string,
    at: string,
    over: {
      direction?: string;
      body?: string | null;
      offer?: Record<string, unknown>;
      card?: unknown;
    } = {},
  ) => ({
    id,
    direction: over.direction ?? 'out',
    body: over.body !== undefined ? over.body : BODY,
    card:
      over.card !== undefined
        ? over.card
        : {
            model_text: '{{when:oab23c}}에 "회로이론 퀴즈" 알려 드릴까요?',
            offer: {
              ref: 'oab23c',
              op: 'create',
              expires_at: FUTURE,
              ...over.offer,
            },
          },
    created_at: at,
  });

  const studentRow = (id: string, body: string, at: string) => ({
    id,
    direction: 'in',
    body,
    card: null,
    created_at: at,
  });

  it('만료 전이고 뒤에 학생 메시지가 없으면 open offer 항목으로 body 그대로 낸다', () => {
    const items = buildLive(
      snap({
        messages: [
          studentRow('m1', '회로이론 퀴즈 언제야?', '2026-12-08T00:59:00Z'),
          offerRow('m2', '2026-12-08T00:59:30Z'),
        ],
      }),
      NOW,
    );
    expect(items).toEqual([
      { id: 'm1', kind: 'me', text: '회로이론 퀴즈 언제야?', read: false },
      {
        id: 'm2',
        kind: 'offer',
        text: BODY,
        ref: 'oab23c',
        op: 'create',
        expiresAtMs: Date.parse(FUTURE),
        state: 'open',
      },
    ]);
  });

  it('만료 시각이 지나면(시각 포함) closed가 된다', () => {
    const expired = buildLive(
      snap({ messages: [offerRow('m1', '2026-12-08T00:29:00Z', { offer: { expires_at: PAST } })] }),
      NOW,
    );
    expect(expired).toMatchObject([{ id: 'm1', kind: 'offer', state: 'closed' }]);

    const exact = buildLive(
      snap({ messages: [offerRow('m1', '2026-12-08T00:30:00Z')] }),
      Date.parse(FUTURE),
    );
    expect(exact).toMatchObject([{ id: 'm1', kind: 'offer', state: 'closed' }]);
  });

  it('done_at이 있으면 만료 전이라도 closed가 된다', () => {
    const items = buildLive(
      snap({
        messages: [
          offerRow('m1', '2026-12-08T00:59:30Z', {
            offer: { op: 'update', done_at: '2026-12-08T00:59:45Z' },
          }),
        ],
      }),
      NOW,
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'offer',
        text: BODY,
        ref: 'oab23c',
        op: 'update',
        expiresAtMs: Date.parse(FUTURE),
        state: 'closed',
      },
    ]);
  });

  it('제안 행 뒤에 학생(direction in) 메시지가 오면 closed가 된다', () => {
    const items = buildLive(
      snap({
        messages: [
          offerRow('m1', '2026-12-08T00:59:30Z'),
          studentRow('m2', '좋아요', '2026-12-08T00:59:50Z'),
        ],
      }),
      NOW,
    );
    expect(items).toMatchObject([
      { id: 'm1', kind: 'offer', state: 'closed' },
      { id: 'm2', kind: 'me', text: '좋아요' },
    ]);
  });

  it('offer가 없거나 모양이 틀리거나 direction이 in이면 같은 글도 말풍선으로 남는다', () => {
    const noOffer = buildLive(
      snap({
        messages: [offerRow('m1', '2026-12-08T00:59:30Z', { card: null })],
      }),
      NOW,
    );
    expect(noOffer).toEqual([{ id: 'm1', kind: 'labre', text: BODY }]);

    const badRef = buildLive(
      snap({
        messages: [offerRow('m1', '2026-12-08T00:59:30Z', { offer: { ref: 'bad' } })],
      }),
      NOW,
    );
    expect(badRef).toEqual([{ id: 'm1', kind: 'labre', text: BODY }]);

    const inbound = buildLive(
      snap({
        messages: [offerRow('m1', '2026-12-08T00:59:30Z', { direction: 'in' })],
      }),
      NOW,
    );
    expect(inbound).toEqual([{ id: 'm1', kind: 'me', text: BODY, read: false }]);
  });

  it('같은 시각이면 id 순으로 안정 정렬한다', () => {
    const at = '2026-12-08T00:59:30Z';
    const a = buildLive(
      snap({
        messages: [
          offerRow('b', at),
          {
            id: 'a',
            direction: 'out',
            body: '회로이론 퀴즈는 목요일이에요.',
            card: null,
            created_at: at,
          },
        ],
      }),
      NOW,
    );
    const b = buildLive(
      snap({
        messages: [
          {
            id: 'a',
            direction: 'out',
            body: '회로이론 퀴즈는 목요일이에요.',
            card: null,
            created_at: at,
          },
          offerRow('b', at),
        ],
      }),
      NOW,
    );
    expect(a.map((i) => [i.id, i.kind])).toEqual([
      ['a', 'labre'],
      ['b', 'offer'],
    ]);
    expect(b.map((i) => [i.id, i.kind])).toEqual([
      ['a', 'labre'],
      ['b', 'offer'],
    ]);
  });

  it('앞뒤 Labre 말풍선(groupBubbles)과 묶이지 않고 각각 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '회로이론 퀴즈는 12/10(목)이에요.',
            card: null,
            created_at: '2026-12-08T00:59:30.000Z',
          },
          offerRow('m2', '2026-12-08T00:59:30.200Z'),
          {
            id: 'm3',
            direction: 'out',
            body: '다른 일정도 확인해 드릴까요?',
            card: null,
            created_at: '2026-12-08T00:59:30.400Z',
          },
        ],
      }),
      NOW,
    );
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['m1', 'labre'],
      ['m2', 'offer'],
      ['m3', 'labre'],
    ]);
  });

  it('nextOfferExpiry는 열려 있는 제안 중 가장 먼저 만료되는 시각을 돌려주고 없으면 null이다', () => {
    const s = snap({
      messages: [
        offerRow('m1', '2026-12-08T00:59:30Z', { offer: { expires_at: '2026-12-08T01:30:00Z' } }),
        offerRow('m2', '2026-12-08T00:59:31Z', { offer: { expires_at: '2026-12-08T01:15:00Z' } }),
      ],
    });
    expect(nextOfferExpiry(s, NOW)).toBe('2026-12-08T01:15:00.000Z');
    expect(nextOfferExpiry(s, Date.parse('2026-12-08T01:15:00Z'))).toBe('2026-12-08T01:30:00.000Z');
    expect(nextOfferExpiry(s, Date.parse('2026-12-08T01:30:00Z'))).toBeNull();

    // 뒤에 학생 메시지가 있으면 null
    expect(
      nextOfferExpiry(
        snap({
          messages: [
            offerRow('m1', '2026-12-08T00:59:30Z'),
            studentRow('m2', '아니요', '2026-12-08T00:59:40Z'),
          ],
        }),
        NOW,
      ),
    ).toBeNull();

    // done_at이 있으면 null
    expect(
      nextOfferExpiry(
        snap({
          messages: [
            offerRow('m1', '2026-12-08T00:59:30Z', {
              offer: { done_at: '2026-12-08T00:59:40Z' },
            }),
          ],
        }),
        NOW,
      ),
    ).toBeNull();
  });

  it('QA 고정 대화(offerCard)는 열려 있는 offer 카드 항목을 만든다', () => {
    const s = readQaChatFixture((k) => (k === 'qaChatFixture' ? 'offerCard' : undefined));
    expect(s).not.toBeNull();
    const items = buildLive(s!);
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['oc1', 'me'],
      ['oc2', 'labre'],
      ['oc3', 'offer'],
    ]);
    expect(items[2]).toMatchObject({
      id: 'oc3',
      kind: 'offer',
      ref: 'oab23c',
      op: 'create',
      state: 'open',
    });
  });
});

describe('buildLive 일정 등록 확인 카드(D-496)', () => {
  const ITEM_ID = 'item-final-1';
  const BODY = '마감으로 적어 뒀어요: 신호와시스템 · 기말고사 · 12/16(수) 15:00';
  const VALID_CARD = {
    type: 'deadline_saved' as const,
    item_id: ITEM_ID,
    title: '기말고사',
    course: '신호와시스템',
    due_at: '2026-12-16T06:00:00Z',
    time_unknown: false,
  };

  const savedRow = (
    id: string,
    at: string,
    over: {
      direction?: string;
      body?: string | null;
      card?: unknown;
      card_ref?: string | null;
    } = {},
  ) => ({
    id,
    direction: over.direction ?? 'out',
    body: over.body !== undefined ? over.body : BODY,
    card: over.card !== undefined ? over.card : VALID_CARD,
    card_ref: over.card_ref !== undefined ? over.card_ref : studentDeadlineCardRef(ITEM_ID),
    created_at: at,
  });

  it('정상 deadline_saved 카드는 deadline_saved 항목으로 낸다', () => {
    const items = buildLive(
      snap({
        messages: [
          savedRow('m1', '2026-12-08T01:00:05Z'),
          savedRow('m2', '2026-12-08T01:01:05Z', {
            card: {
              ...VALID_CARD,
              item_id: 'item-2',
              course: null,
              time_unknown: true,
            },
            card_ref: studentDeadlineCardRef('item-2'),
          }),
        ],
      }),
    );
    expect(items).toEqual([
      {
        id: 'm1',
        kind: 'deadline_saved',
        title: '기말고사',
        course: '신호와시스템',
        dueAt: '2026-12-16T06:00:00Z',
        timeUnknown: false,
      },
      {
        id: 'm2',
        kind: 'deadline_saved',
        title: '기말고사',
        course: null,
        dueAt: '2026-12-16T06:00:00Z',
        timeUnknown: true,
      },
    ]);
  });

  it('스키마 불일치·item_id 불일치·카드 없음·card_ref 없음·in 방향은 말풍선으로 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          savedRow('m1', '2026-12-08T01:00:00Z', {
            card: { ...VALID_CARD, extra: 'nope' },
            body: '알 수 없는 칸',
          }),
          savedRow('m2', '2026-12-08T01:01:00Z', {
            card: { ...VALID_CARD, due_at: '2026-12-16' },
            body: '잘못된 시각',
          }),
          savedRow('m3', '2026-12-08T01:02:00Z', {
            card: { ...VALID_CARD, item_id: 'other-id' },
            body: 'item_id 불일치',
          }),
          savedRow('m4', '2026-12-08T01:03:00Z', {
            card: null,
            body: '카드 없음',
          }),
          savedRow('m5', '2026-12-08T01:04:00Z', {
            card_ref: null,
            body: 'card_ref 없음',
          }),
          savedRow('m6', '2026-12-08T01:05:00Z', {
            direction: 'in',
            body: '학생 메시지',
          }),
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['labre', '알 수 없는 칸'],
      ['labre', '잘못된 시각'],
      ['labre', 'item_id 불일치'],
      ['labre', '카드 없음'],
      ['labre', 'card_ref 없음'],
      ['me', '학생 메시지'],
    ]);
  });

  it('앞뒤 Labre 말풍선(groupBubbles)과 묶이지 않고 각각 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '일정 확인했어요.',
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:05.000Z',
          },
          savedRow('m2', '2026-12-08T01:00:05.200Z'),
          {
            id: 'm3',
            direction: 'out',
            body: '시험 전날 알림도 넣어 드릴까요?',
            card: null,
            card_ref: null,
            created_at: '2026-12-08T01:00:05.400Z',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['m1', 'labre'],
      ['m2', 'deadline_saved'],
      ['m3', 'labre'],
    ]);
  });

  it('QA 고정 대화(deadlineSaved)는 deadline_saved 카드 항목을 만든다', () => {
    const s = readQaChatFixture((k) => (k === 'qaChatFixture' ? 'deadlineSaved' : undefined));
    expect(s).not.toBeNull();
    const items = buildLive(s!);
    expect(items).toEqual([
      {
        id: 'ds1',
        kind: 'me',
        text: '신호와시스템 기말고사 12월 16일 오후 3시야, 일정에 넣어 줘',
        read: true,
      },
      {
        id: 'ds2',
        kind: 'deadline_saved',
        title: '기말고사',
        course: '신호와시스템',
        dueAt: '2026-12-16T06:00:00Z',
        timeUnknown: false,
      },
    ]);
  });
});

describe('buildLive 제출 확인 카드(D-497)', () => {
  const VALID_SUBMISSIONS = [
    {
      item_id: 'sub-1',
      title: '회로이론 과제 3',
      course: '회로이론',
      due_at: '2026-12-08T14:59:00Z',
      submitted: true,
      submitted_at: '2026-12-07T12:30:00Z',
    },
    {
      item_id: 'sub-2',
      title: '과목D 과제 2',
      course: '과목D',
      due_at: '2026-12-05T14:59:00Z',
      submitted: false,
      submitted_at: null,
    },
  ];

  const subRow = (
    id: string,
    at: string,
    over: {
      direction?: string;
      body?: string | null;
      card?: unknown;
      card_ref?: string | null;
    } = {},
  ) => ({
    id,
    direction: over.direction ?? 'out',
    body: over.body !== undefined ? over.body : '2건 중 1건 제출했어요.',
    card: over.card !== undefined ? over.card : { submissions: VALID_SUBMISSIONS },
    card_ref: over.card_ref ?? null,
    created_at: at,
  });

  it('정상 card.submissions out 행은 말풍선 글을 그대로 두고 바로 뒤에 submissions 카드를 더한다', () => {
    const items = buildLive(
      snap({
        messages: [
          subRow('m1', '2026-12-08T01:00:05Z'),
          {
            id: 'm2',
            direction: 'out',
            body: '다음 안내예요.',
            card: null,
            created_at: '2026-12-08T01:00:06Z',
          },
        ],
      }),
    );
    expect(items).toEqual([
      { id: 'm1', kind: 'labre', text: '2건 중 1건 제출했어요.' },
      { id: 'submissions-m1', kind: 'submissions', items: VALID_SUBMISSIONS },
      { id: 'm2', kind: 'labre', text: '다음 안내예요.' },
    ]);
  });

  it('틀린 모양의 card.submissions나 direction in 행은 카드를 더하지 않고 말풍선만 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          subRow('m1', '2026-12-08T01:00:00Z', {
            card: { submissions: [] },
            body: '빈 배열',
          }),
          subRow('m2', '2026-12-08T01:01:00Z', {
            card: {
              submissions: [
                {
                  ...VALID_SUBMISSIONS[1],
                  submitted: false,
                  submitted_at: '2026-12-07T12:30:00Z',
                },
              ],
            },
            body: '미제출인데 제출 시각 있음',
          }),
          subRow('m3', '2026-12-08T01:02:00Z', {
            card: { submissions: 'not-an-array' },
            body: '배열 아님',
          }),
          subRow('m4', '2026-12-08T01:03:00Z', {
            card: { submissions: [{ ...VALID_SUBMISSIONS[0], extra: 1 }] },
            body: '알 수 없는 칸',
          }),
          subRow('m5', '2026-12-08T01:04:00Z', {
            direction: 'in',
            body: '학생 메시지',
          }),
        ],
      }),
    );
    expect(items.map((i) => [i.kind, 'text' in i ? i.text : ''])).toEqual([
      ['labre', '빈 배열'],
      ['labre', '미제출인데 제출 시각 있음'],
      ['labre', '배열 아님'],
      ['labre', '알 수 없는 칸'],
      ['me', '학생 메시지'],
    ]);
  });

  it('submissions가 없는 일반 행은 그대로 말풍선만 남는다', () => {
    const items = buildLive(
      snap({
        messages: [
          subRow('m1', '2026-12-08T01:00:00Z', { card: null, body: '카드 없음' }),
          subRow('m2', '2026-12-08T01:01:00Z', {
            card: { model_text: '원문' },
            body: '다른 카드 칸만 있음',
          }),
        ],
      }),
    );
    expect(items).toEqual([
      { id: 'm1', kind: 'labre', text: '카드 없음' },
      { id: 'm2', kind: 'labre', text: '다른 카드 칸만 있음' },
    ]);
  });

  it('제출 확인 카드가 붙는 말풍선은 앞뒤 말풍선(groupBubbles)과 묶이지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [
          {
            id: 'm1',
            direction: 'out',
            body: '확인해 봤어요.',
            card: null,
            created_at: '2026-12-08T01:00:05.000Z',
          },
          subRow('m2', '2026-12-08T01:00:05.200Z'),
          {
            id: 'm3',
            direction: 'out',
            body: '미제출 과제를 먼저 챙겨 보세요.',
            card: null,
            created_at: '2026-12-08T01:00:05.400Z',
          },
        ],
      }),
    );
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['m1', 'labre'],
      ['m2', 'labre'],
      ['submissions-m2', 'submissions'],
      ['m3', 'labre'],
    ]);
  });

  it('QA 고정 대화(submissionsCard)는 말풍선 뒤에 submissions 카드 항목을 만든다', () => {
    const s = readQaChatFixture((k) => (k === 'qaChatFixture' ? 'submissionsCard' : undefined));
    expect(s).not.toBeNull();
    const items = buildLive(s!);
    expect(items.map((i) => [i.id, i.kind])).toEqual([
      ['sb1', 'me'],
      ['sb2', 'labre'],
      ['submissions-sb2', 'submissions'],
    ]);
    const card = items[2];
    expect(card?.kind).toBe('submissions');
    if (card?.kind === 'submissions') {
      expect(card.items).toHaveLength(3);
    }
  });
});

describe('buildLive: 라브레가 한 일 행(D-544)', () => {
  const U1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const U2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const TURN = '11111111-1111-4111-8111-111111111111';
  const BASE = Date.parse('2026-12-07T01:00:00.000Z');
  let seq = 1;
  const iso = (sec: number) => new Date(BASE + Math.round(sec * 1000)).toISOString();
  const step = (
    workRef: string,
    sec: number,
    kind: WorkStepRow['kind'],
    label: string | null,
    extra: Partial<WorkStepRow> = {},
  ): WorkStepRow => {
    const id = seq++;
    return {
      id,
      at: iso(sec),
      work_ref: workRef,
      ask_ref: null,
      turn_id: TURN,
      turn_kind: 'student',
      step_no: id,
      kind,
      label,
      state: null,
      item_count: null,
      source_kind: 'system',
      in_message_id: null,
      task_id: null,
      ...extra,
    };
  };
  const msg = (id: string, direction: 'in' | 'out', sec: number, body = id) => ({
    id,
    direction,
    body,
    card: null,
    created_at: iso(sec),
  });
  const ids = (items: ReturnType<typeof buildLive>) => items.map((i) => i.id);
  const REF1 = `m:${U1}`;
  const scene1 = (ref: string): WorkStepRow[] => [
    step(ref, 2.4, 'tool_call', 'read_lms'),
    step(ref, 4.4, 'tool_result', 'read_lms', { state: 'ok', item_count: 3 }),
    step(ref, 38.6, 'done', 'done.answered'),
  ];

  it('workSteps가 없거나 비었거나 undefined면 결과가 같다', () => {
    const base = snap({
      messages: [msg('m1', 'in', 0), msg('m2', 'out', 2)],
      tasks: [{ id: 't1', goal: '과제', status: 'running', created_at: iso(1) }],
    });
    const want = JSON.stringify(buildLive(base, BASE));
    expect(JSON.stringify(buildLive({ ...base, workSteps: [] }, BASE))).toBe(want);
    expect(JSON.stringify(buildLive({ ...base, workSteps: undefined }, BASE))).toBe(want);
    expect(buildLive(base, BASE).some((i) => i.kind === 'steps')).toBe(false);
  });

  it('장면 1: 학생 말 → 말풍선 → 한 일 → 마지막 말풍선', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 0), msg('b1', 'out', 2.0), msg('b2', 'out', 41.4)],
        workSteps: scene1(REF1),
      }),
      BASE,
    );
    expect(ids(items)).toEqual([U1, 'b1', `steps:${REF1}`, 'b2']);
    const row = items[2]!;
    expect(row.kind === 'steps' && row.workRef).toBe(REF1);
    expect(row.kind === 'steps' && row.view.status).toBe('done');
    expect(row.kind === 'steps' && row.taskId).toBeNull();
  });

  it('장면 2: 학생 말 → 한 일 → 답 말풍선', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 0), msg('b1', 'out', 11.3)],
        workSteps: [
          step(REF1, 0.8, 'tool_call', 'check_deadlines'),
          step(REF1, 2.4, 'tool_result', 'check_deadlines', { state: 'ok', item_count: 3 }),
          step(REF1, 8.8, 'done', 'done.answered'),
        ],
      }),
      BASE,
    );
    expect(ids(items)).toEqual([U1, `steps:${REF1}`, 'b1']);
  });

  it('서버 시각이 학생 말보다 앞서도 학생 말 아래에 놓인다', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 10), msg('b1', 'out', 20)],
        workSteps: [
          step(REF1, 9.5, 'tool_call', 'read_lms'),
          step(REF1, 12, 'done', 'done.answered'),
        ],
      }),
      BASE,
    );
    expect(ids(items)).toEqual([U1, `steps:${REF1}`, 'b1']);
  });

  it('메시지 목록에 없는 m: 일도 시각대로 놓이고 던지지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [msg('x1', 'in', 0), msg('x2', 'out', 100)],
        workSteps: scene1(`m:${U2}`).map((r) => ({ ...r, at: iso(50) })),
      }),
      BASE,
    );
    expect(ids(items)).toEqual(['x1', `steps:m:${U2}`, 'x2']);
  });

  it('t:·e: 묶음은 첫 행 시각 그대로, taskId는 묶음의 작업', () => {
    const TASK = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const tRef = `t:${TASK}`;
    const eRef = `e:${U2}`;
    const items = buildLive(
      snap({
        messages: [msg('x1', 'in', 0), msg('x2', 'out', 100)],
        workSteps: [
          step(tRef, 30, 'tool_call', 'read_lms', { task_id: TASK }),
          step(tRef, 31, 'done', 'done.completed', { task_id: TASK }),
          step(eRef, 60, 'tool_call', 'read_lms'),
          step(eRef, 61, 'done', 'done.silent'),
        ],
      }),
      BASE,
    );
    expect(ids(items)).toEqual(['x1', `steps:${tRef}`, `steps:${eRef}`, 'x2']);
    const t = items[1]!;
    expect(t.kind === 'steps' && t.taskId).toBe(TASK);
  });

  it('서로 다른 work_ref 둘이 섞여도 각자 묶이고 시각 순', () => {
    const REF2 = `m:${U2}`;
    const rows = [
      step(REF1, 1, 'tool_call', 'read_lms'),
      step(REF2, 21, 'tool_call', 'read_lms'),
      step(REF1, 2, 'done', 'done.answered'),
      step(REF2, 22, 'done', 'done.answered'),
    ];
    const items = buildLive(
      snap({ messages: [msg(U1, 'in', 0), msg(U2, 'in', 20)], workSteps: rows }),
      BASE,
    );
    expect(ids(items)).toEqual([U1, `steps:${REF1}`, U2, `steps:${REF2}`]);
    const first = items[1]!;
    expect(first.kind === 'steps' && first.view.lines).toHaveLength(1);
  });

  it('같은 입력을 두 번 부르면 JSON이 같고 reuseItems를 거치면 같은 객체', () => {
    const input = snap({
      messages: [msg(U1, 'in', 0), msg('b1', 'out', 2)],
      workSteps: scene1(REF1),
    });
    const a = buildLive(input, BASE);
    const b = buildLive(input, BASE + 60_000);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    const out = reuseItems(a, b);
    expect(out).toBe(a);
    expect(out.find((i) => i.kind === 'steps')).toBe(a.find((i) => i.kind === 'steps'));
  });

  it('줄이 없는 묶음은 행이 없다', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 0)],
        workSteps: [step(REF1, 1, 'done', 'done.silent')],
      }),
      BASE,
    );
    expect(items.some((i) => i.kind === 'steps')).toBe(false);
  });

  it('한 일 행이 있어도 기존 종류의 id·필드는 그대로', () => {
    const base = snap({
      messages: [msg(U1, 'in', 0), msg('b1', 'out', 2)],
      tasks: [{ id: 't1', goal: '과제', status: 'running', created_at: iso(1) }],
    });
    const plain = buildLive(base, BASE);
    const withSteps = buildLive({ ...base, workSteps: scene1(REF1) }, BASE);
    expect(withSteps.filter((i) => i.kind !== 'steps')).toEqual(plain);
  });

  it('같은 시각이면 말풍선·카드가 먼저, 한 일 행이 그다음', () => {
    const items = buildLive(
      snap({
        messages: [msg('0aa', 'out', 5), msg('zzz', 'out', 5)],
        workSteps: [step('e:' + U2, 5, 'tool_call', 'read_lms')],
      }),
      BASE,
    );
    expect(items.at(-1)!.id).toBe(`steps:e:${U2}`);
  });
});

describe('buildLive: 작업 진행 카드 대체(D-549)', () => {
  const U1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const T1 = '11111111-1111-4111-8111-111111111111';
  const T2 = '22222222-2222-4222-8222-222222222222';
  const TURN = '33333333-3333-4333-8333-333333333333';
  const BASE = Date.parse('2026-12-07T01:00:00.000Z');
  let seq = 100;
  const iso = (sec: number) => new Date(BASE + Math.round(sec * 1000)).toISOString();
  const step = (
    workRef: string,
    sec: number,
    kind: WorkStepRow['kind'],
    label: string | null,
    extra: Partial<WorkStepRow> = {},
  ): WorkStepRow => {
    const id = seq++;
    return {
      id,
      at: iso(sec),
      work_ref: workRef,
      ask_ref: null,
      turn_id: TURN,
      turn_kind: 'student',
      step_no: id,
      kind,
      label,
      state: null,
      item_count: null,
      source_kind: 'task',
      in_message_id: null,
      task_id: null,
      ...extra,
    };
  };
  const msg = (id: string, direction: 'in' | 'out', sec: number, body = id) => ({
    id,
    direction,
    body,
    card: null,
    created_at: iso(sec),
  });

  it('같은 task_id의 발걸음 행이 steps 행으로 들어간 작업은 task 행을 만들지 않는다', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 0), msg('b1', 'out', 1, '확인해 볼게요.')],
        tasks: [{ id: T1, goal: '출결 확인', status: 'running', created_at: iso(2) }],
        workSteps: [
          step(`m:${U1}`, 2, 'tool_call', 'request_login', { task_id: T1 }),
          step(`m:${U1}`, 4, 'wait', 'wait.task', { task_id: T1 }),
        ],
      }),
      BASE,
    );
    expect(items.some((i) => i.kind === 'task')).toBe(false);
    const s = items.find((i) => i.kind === 'steps');
    expect(s?.kind).toBe('steps');
    if (s?.kind === 'steps') {
      expect(s.task).toEqual({ taskId: T1, live: false, stalled: false });
    }
  });

  it('작업 둘 중 발걸음 행이 있는 작업만 task 행을 빼고, 없는 작업은 task 행을 유지한다', () => {
    const items = buildLive(
      snap({
        messages: [msg(U1, 'in', 0)],
        tasks: [
          { id: T1, goal: '발걸음 있는 작업', status: 'running', created_at: iso(2) },
          { id: T2, goal: '발걸음 없는 작업', status: 'running', created_at: iso(3) },
        ],
        workSteps: [step(`t:${T1}`, 2, 'tool_call', 'request_login', { task_id: T1 })],
      }),
      BASE,
    );
    expect(items.filter((i) => i.kind === 'task').map((i) => i.id)).toEqual([`task-${T2}`]);
    const stepsRow = items.find((i) => i.kind === 'steps');
    expect(stepsRow?.kind === 'steps' && stepsRow.task).toEqual({
      taskId: T1,
      live: false,
      stalled: false,
    });
  });

  it('발걸음 행이 있어도 줄이 0개라 steps 행이 안 만들어지면 task 행을 유지한다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: T1, goal: '출결 확인', status: 'running', created_at: iso(2) }],
        workSteps: [step(`t:${T1}`, 2, 'done', 'done.silent', { task_id: T1 })],
      }),
      BASE,
    );
    expect(items.some((i) => i.kind === 'steps')).toBe(false);
    expect(items.map((i) => i.id)).toEqual([`task-${T1}`]);
  });

  it('같은 작업의 승인·넘겨받기(otp·easy_auth·handoff)·결과 카드는 그대로 따로 나온다', () => {
    const withApprovals = buildLive(
      snap({
        tasks: [{ id: T1, goal: '장학 신청', status: 'waiting_human', created_at: iso(2) }],
        approvals: [
          {
            id: 'a1',
            task_id: T1,
            tier: 'approve',
            action: 'submit',
            summary: '제출',
            status: 'pending',
          },
          {
            id: 'a2',
            task_id: T1,
            tier: 'human',
            action: 'otp',
            summary: '인증번호',
            status: 'pending',
          },
          {
            id: 'a3',
            task_id: T1,
            tier: 'human',
            action: 'easy_auth',
            summary: '간편인증',
            status: 'pending',
          },
          {
            id: 'a4',
            task_id: T1,
            tier: 'human',
            action: 'handoff',
            summary: '직접 필요',
            status: 'pending',
            phase: 'requested',
            deadline_at: iso(600),
          },
        ],
        workSteps: [step(`t:${T1}`, 2, 'tool_call', 'request_login', { task_id: T1 })],
      }),
      BASE,
    );
    expect(withApprovals.some((i) => i.kind === 'task')).toBe(false);
    expect(withApprovals.map((i) => i.kind).sort()).toEqual([
      'approval',
      'easy_auth',
      'handoff',
      'otp',
      'steps',
    ]);
    const stepsRow = withApprovals.find((i) => i.kind === 'steps');
    expect(stepsRow?.kind === 'steps' && stepsRow.task).toEqual({
      taskId: T1,
      live: true,
      stalled: false,
    });

    const withResult = buildLive(
      snap({
        tasks: [
          { id: T1, goal: '장학 신청', status: 'done', created_at: iso(2), finished_at: iso(9) },
        ],
        workSteps: [
          step(`t:${T1}`, 2, 'tool_call', 'request_login', { task_id: T1 }),
          step(`t:${T1}`, 9, 'done', 'done.completed', { task_id: T1 }),
        ],
      }),
      BASE,
    );
    // D-639: 결과 카드 비표시
    expect(withResult.map((i) => i.kind)).toEqual(['steps']);
    const doneSteps = withResult.find((i) => i.kind === 'steps');
    expect(doneSteps?.kind === 'steps' && doneSteps.task).toBeUndefined();
  });

  it('멈춘 작업(stalled)은 task 행도 없고 steps.task도 없어 중지·보기를 숨긴다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: T1, goal: '장학 신청', status: 'waiting_human', created_at: iso(2) }],
        approvals: [
          {
            id: 'h1',
            task_id: T1,
            tier: 'human',
            action: 'handoff',
            summary: '직접 필요',
            status: 'pending',
            phase: 'parked',
            deadline_at: iso(-10),
          },
        ],
        workSteps: [step(`t:${T1}`, 2, 'tool_call', 'request_login', { task_id: T1 })],
      }),
      BASE,
    );
    // 넘겨받기 카드 v2: 멈춘 작업은 task 행도 없고 handoff 항목도 없고 steps.task도 없어 중지·보기를 숨긴다
    expect(items.some((i) => i.kind === 'task')).toBe(false);
    expect(items.some((i) => i.kind === 'handoff')).toBe(false);
    const stepsRow = items.find((i) => i.kind === 'steps');
    expect(stepsRow?.kind === 'steps' && stepsRow.task).toBeUndefined();
  });

  it('맡긴 작업 steps 행에도 시계 값이 없어 reuseItems가 같은 객체를 돌려준다', () => {
    const input = snap({
      messages: [msg(U1, 'in', 0), msg('b1', 'out', 1)],
      tasks: [{ id: T1, goal: '출결 확인', status: 'running', created_at: iso(2) }],
      workSteps: [
        step(`m:${U1}`, 2, 'tool_call', 'request_login', { task_id: T1 }),
        step(`m:${U1}`, 4, 'wait', 'wait.task', { task_id: T1 }),
      ],
    });
    const a = buildLive(input, BASE);
    const b = buildLive(input, BASE + 60_000);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    const out = reuseItems(a, b);
    expect(out).toBe(a);
    expect(out.find((i) => i.kind === 'steps')).toBe(a.find((i) => i.kind === 'steps'));
  });
});
