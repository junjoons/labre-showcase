// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(ChatScreen이 정적 분기로 require).
// launch arg `-qaChatFixture markdown|order|resultmd` 로 대화 화면에 고정 스냅샷을 그린다. 실제 학생 데이터 없음.
import { useEffect, useRef, useState } from 'react';
import type { ChatSnapshot, MessageRow } from '../../data/supabase/chatTypes';

const MARKDOWN_REPLY = [
  '## 이번 주 정리',
  '',
  '**마감 3건**이 남았어요. *가장 급한 것부터* 적었어요.',
  '',
  '1. 회로이론 1주차 강의 영상 - `3/5(목) 23:59`',
  '2. 수강정정 마감 - 3/6(금) 17:00',
  '3. 전자기학 과제 1',
  '',
  '준비물',
  '- 학번과 **비밀번호는 묻지 않아요**',
  '- 파일은 `report.pdf` 하나',
  '  - 용량은 10MB 이하',
  '',
  '```',
  'submit --file report.pdf',
  '```',
  '',
  '원문은 [학사 공지](https://academic.example.com/notice/1)에서 볼 수 있어요.',
  '이건 링크가 아니에요: [열기](javascript:alert(1)) 그리고 <b>태그</b>',
].join('\n');

// 실제 에이전트 작업의 '완료' 보고(D-38 실기기 피드백 재현). 실제 학생 데이터 없음.
const RESULT_REPORT = [
  '**결석은 없습니다.**',
  '',
  '- 회로이론: 출석 12회, 결석 0회',
  '- 전자기학: 출석 11회, 결석 0회',
  '',
  '자세한 내용은 [출결 안내](https://academic.example.com/attendance)에서 볼 수 있어요.',
].join('\n');

// D-53 실기기 재현: 제목 줄 하나 + 영어 긴 제목 6개 번호 목록. 실제 학생 데이터 없음.
export const DEADLINES_REPLY = [
  '남은 마감이에요',
  '',
  '1. 과제1 (3/9)',
  '2. 과제2 (3/9)',
  '3. 과제3 (3/23)',
  '4. 과제4 (4/17)',
  '5. 과제5 (4/17)',
  '6. 과제6 (4/17)',
].join('\n');

const base = { card: null, card_ref: null } as const;

// 입력 중은 만료 전이어야 보이므로 넉넉히 앞 시각을 쓴다(QA 캡처 전용).
const farFuture = new Date(Date.now() + 6 * 3600_000).toISOString();
const readThread: ChatSnapshot['messages'] = [
  {
    id: 'm1',
    direction: 'in',
    body: '이번 주 마감 알려줘',
    ...base,
    created_at: '2026-03-04T01:00:00Z',
    read_at: '2026-03-04T01:00:02Z',
  },
  {
    id: 'm2',
    direction: 'out',
    body: '이번 주 마감은 3건이에요.',
    ...base,
    created_at: '2026-03-04T01:00:05Z',
  },
  {
    id: 'm3',
    direction: 'in',
    body: '수강정정은 언제까지야?',
    ...base,
    created_at: '2026-03-04T01:01:00Z',
    read_at: '2026-03-04T01:01:02Z',
  },
];

const SNAPSHOTS: Record<string, ChatSnapshot> = {
  markdown: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '이번 주 뭐 해야 해? **굵게** 안 바뀜',
        ...base,
        created_at: '2026-03-04T01:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: MARKDOWN_REPLY,
        ...base,
        created_at: '2026-03-04T01:00:05Z',
      },
    ],
    tasks: [],
    approvals: [],
    steps: [],
  },
  deadlines: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '[실사용 대화 가림]',
        ...base,
        created_at: '2026-03-04T01:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: DEADLINES_REPLY,
        ...base,
        created_at: '2026-03-04T01:00:05Z',
      },
    ],
    tasks: [],
    approvals: [],
    steps: [],
  },
  // D-58: 기억 칩 둘('기억했어요'와 '잊었어요'). 번호는 data/qaMemories와 맞춘다.
  memory: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '앞으로 답은 세 줄 안으로 짧게 해 줘',
        card: null,
        card_ref: null,
        created_at: '2026-03-04T01:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: '기억했어요: 답은 세 줄 안으로 짧게',
        card: { type: 'memory_saved', ref: 'm1', body: '답은 세 줄 안으로 짧게' },
        card_ref: null,
        created_at: '2026-03-04T01:00:03Z',
      },
      {
        id: 'm3',
        direction: 'out',
        body: '네, 앞으로 짧게 답할게요.',
        ...base,
        created_at: '2026-03-04T01:00:04Z',
      },
      {
        id: 'm4',
        direction: 'in',
        body: '이모지 쓰지 말라는 건 잊어 줘',
        ...base,
        created_at: '2026-03-04T01:05:00Z',
      },
      {
        id: 'm5',
        direction: 'out',
        body: '말씀하신 기억은 지웠어요.',
        card: { type: 'memory_forgotten', refs: ['m2'], undo: true },
        card_ref: null,
        created_at: '2026-03-04T01:05:03Z',
      },
    ],
    tasks: [],
    approvals: [],
    steps: [],
  },
  // D-60: 루틴 카드 둘('알림을 만들었어요'와 '취소했어요'). 번호는 data/qaRoutines와 맞춘다.
  routine: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '매주 월요일 아침 9시에 이번 주 마감 알려 줘',
        ...base,
        created_at: '2026-03-04T01:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: '알림을 만들었어요: 매주 월 09:00 · 이번 주 마감',
        card: {
          type: 'routine_saved',
          ref: 'r2',
          description: '매주 월 09:00 · 이번 주 마감',
          next_runs: [
            '2026-11-16T00:00:00.000Z',
            '2026-11-23T00:00:00.000Z',
            '2026-11-30T00:00:00.000Z',
          ],
          status: 'active',
        },
        card_ref: null,
        created_at: '2026-03-04T01:00:03Z',
      },
      {
        id: 'm3',
        direction: 'in',
        body: '동아리 회의 알림은 취소해 줘',
        ...base,
        created_at: '2026-03-04T01:05:00Z',
      },
      {
        id: 'm4',
        direction: 'out',
        body: '알림을 취소했어요: 11/10(화) 15:00 · 동아리 회의 알림',
        card: { type: 'routine_cancelled', ref: 'r1' },
        card_ref: null,
        created_at: '2026-03-04T01:05:03Z',
      },
    ],
    tasks: [],
    approvals: [],
    steps: [],
  },
  // 어시스턴트가 쓴 Markdown 보고가 결과 카드로. 작업 제목이 Markdown 글자여도 템플릿 문구는 그대로 둔다.
  resultmd: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '이번 학기 결석 있는지 확인해 줘',
        ...base,
        created_at: '2026-03-04T00:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: RESULT_REPORT,
        ...base,
        card_ref: 'result:t1',
        created_at: '2026-03-04T00:10:00Z',
      },
    ],
    tasks: [
      {
        id: 't1',
        goal: '출결 확인',
        status: 'done',
        created_at: '2026-03-04T00:00:01Z',
        finished_at: '2026-03-04T00:10:00Z',
      },
      {
        id: 't2',
        goal: '**장학** 서류 확인',
        status: 'failed',
        created_at: '2026-03-04T00:20:00Z',
        finished_at: '2026-03-04T00:25:00Z',
      },
    ],
    approvals: [],
    steps: [],
  },
  // 마지막 학생 말풍선 아래에만 '읽음'
  read: { messages: readThread, tasks: [], approvals: [], steps: [] },
  // 읽음 + 어시스턴트 쪽 '입력 중' 말풍선
  typing: {
    messages: readThread,
    tasks: [],
    approvals: [],
    steps: [],
    typingUntil: farFuture,
  },
  // 앞서 끝난 작업의 결과·넘겨받기 카드가 먼저 있고, 그 뒤에 새 메시지를 보낸 대화.
  order: {
    messages: [
      {
        id: 'm1',
        direction: 'in',
        body: '장학 신청 서류 확인해 줘',
        ...base,
        created_at: '2026-03-04T00:00:00Z',
      },
      {
        id: 'm2',
        direction: 'out',
        body: '교내장학 신청서를 확인하고 정리했어요.',
        ...base,
        card_ref: 'result:t1',
        created_at: '2026-03-04T00:10:00Z',
      },
      {
        id: 'm3',
        direction: 'in',
        body: '방금 보낸 새 메시지예요',
        ...base,
        created_at: '2026-03-04T02:00:00Z',
      },
    ],
    tasks: [
      {
        id: 't1',
        goal: '장학 신청 서류 확인',
        status: 'done',
        created_at: '2026-03-04T00:00:01Z',
        finished_at: '2026-03-04T00:10:00Z',
      },
      {
        id: 't2',
        goal: '수강 정정 조회',
        status: 'waiting_human',
        created_at: '2026-03-04T00:30:00Z',
      },
      {
        id: 't3',
        goal: '도서관 좌석 예약',
        status: 'waiting_human',
        created_at: '2026-03-04T01:00:00Z',
      },
    ],
    approvals: [
      {
        id: 'a2',
        task_id: 't2',
        tier: 'human',
        action: 'captcha',
        summary: '보안 문자는 직접 입력해 주세요',
        status: 'pending',
      },
      {
        id: 'a3',
        task_id: 't3',
        tier: 'human',
        action: 'captcha',
        summary: '보안 문자는 직접 입력해 주세요',
        status: 'pending',
      },
    ],
    steps: [],
  },
};

// D-91 작업 진행·승인 장면. 가짜 데이터(실제 학생 데이터 없음). 단계 시각은 task_steps.created_at 값이다.
const agentMessages: MessageRow[] = [
  {
    id: 'g1',
    direction: 'in',
    body: '교내장학 신청해 줘',
    ...base,
    created_at: '2026-03-04T00:58:00Z',
    read_at: '2026-03-04T00:58:02Z',
  },
  {
    id: 'g2',
    direction: 'out',
    body: '맡겨 주신 교내장학 신청을 진행하고 있어요.',
    ...base,
    created_at: '2026-03-04T00:58:10Z',
  },
];
const agentTask = (status: string) => ({
  id: 't1',
  goal: '교내장학 신청',
  status,
  created_at: '2026-03-04T00:59:00Z',
});
const agentSteps = (n: number) =>
  [
    { action: '학과 공지 확인', at: '2026-03-04T01:00:00Z' },
    { action: '신청서 작성', at: '2026-03-04T01:03:00Z' },
    { action: '제출 전 승인', at: '2026-03-04T01:05:00Z' },
    { action: '신청서 제출', at: '2026-03-04T01:07:00Z' },
  ]
    .slice(0, n)
    .map((x, i) => ({
      id: i + 1,
      task_id: 't1',
      action: x.action,
      target: null,
      result: null,
      created_at: x.at,
    }));
const agentApproval = (action: string, summary: string) => ({
  id: 'a1',
  task_id: 't1',
  tier: 'approve',
  action,
  summary,
  status: 'pending',
});
SNAPSHOTS.task = {
  messages: agentMessages,
  tasks: [agentTask('running')],
  approvals: [],
  steps: agentSteps(2),
};
SNAPSHOTS.approval = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [agentApproval('submit', '교내장학 신청서 제출')],
  steps: agentSteps(3),
};
SNAPSHOTS.aiApproval = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [agentApproval('ai_submit', '회로이론 과제 1 보고서 제출')],
  steps: agentSteps(3),
};
// 결정 뒤: 대기 승인이 빠지고(입력창 위 카드와 탭 바 내림이 풀림) 단계 기록이 이어진다.
SNAPSHOTS.approved = {
  messages: agentMessages,
  tasks: [agentTask('running')],
  approvals: [],
  steps: agentSteps(4),
};

export function readQaChatFixture(get: (key: string) => unknown): ChatSnapshot | null {
  const name = get('qaChatFixture');
  return typeof name === 'string' ? (SNAPSHOTS[name] ?? null) : null;
}

// launch arg `-qaComposer focus|one|multi`: 입력칸을 포커스한 채로 연다(one은 한 줄, multi는 세 줄 글을 미리 채움).
export function readQaComposer(get: (key: string) => unknown): { text: string } | null {
  const v = get('qaComposer');
  if (v === 'focus') return { text: '' };
  if (v === 'one') return { text: '내일 퀴즈는 몇 시예요?' };
  if (v === 'multi')
    return {
      text: '내일 회로이론 퀴즈가 언제였죠?\n수강정정은 3/6까지 맞나요?\n그리고 MT 신청도 알려 주세요.',
    };
  return null;
}

// D-47 움직임 녹화용. launch arg `-qaChatFixture long -qaChatScene send|reply|card` 로 같은 시점에 같은 일이 일어나게 한다.
// 일반 번들에는 없다(ChatScreen이 정적 분기로 require).
const LONG_TEXTS = [
  '이번 주 마감 알려줘',
  '이번 주 마감은 3건이에요.',
  '수강정정은 언제까지야?',
  '3/6(금) 오후 5시에 닫혀요.',
  '전자기학 과제는?',
  '전자기학 과제 1은 3/6(금) 23:59까지예요.',
  '회로이론 퀴즈는 바뀌었어?',
  '3/25(수)로 바뀌었어요. 교수님이 수업 중에 말씀하셨어요.',
  '학생회 MT 신청은?',
  '3/5(목)까지예요. 선택 일정이라 알림은 보내지 않았어요.',
  '고마워',
  '언제든 물어보세요.',
];
const longThread: MessageRow[] = LONG_TEXTS.map((body, i) => ({
  id: `l${i}`,
  direction: i % 2 === 0 ? 'in' : 'out',
  body,
  ...base,
  created_at: `2026-03-04T01:${String(10 + i).padStart(2, '0')}:00Z`,
  read_at: i % 2 === 0 ? `2026-03-04T01:${String(10 + i).padStart(2, '0')}:02Z` : null,
}));
SNAPSHOTS.long = { messages: longThread, tasks: [], approvals: [], steps: [] };
// D-90 위쪽 페이드 캡처용: 긴 대화 끝에 긴 Markdown 답이 와서, 앞 메시지들이 위쪽 가장자리 뒤로 지나간다.
SNAPSHOTS.scroll = {
  messages: [
    ...longThread,
    {
      id: 'l-md',
      direction: 'out',
      body: MARKDOWN_REPLY,
      ...base,
      created_at: '2026-03-04T01:40:00Z',
      read_at: null,
    },
  ],
  tasks: [],
  approvals: [],
  steps: [],
};

const SCENE_AT = 2500;
const SCENE_TEXT = '내일 퀴즈는 몇 시예요?';
const nowIso = () => new Date().toISOString();

export interface QaChat {
  snap: ChatSnapshot;
  /** 서버가 받은 것처럼 350ms 뒤 학생 메시지 행을 만든다(Realtime 삽입 흉내) */
  send: (text: string) => Promise<void>;
  /** 장면 시작 때 화면이 보낼 말(send 장면) */
  autoSend: string | null;
  autoSendAt: number;
  /** 승인 응답 흉내: 그 대기 승인을 빼고 작업을 running으로 돌린다(실제 응답 뒤 Realtime 행과 같은 결과) */
  respond: (approvalId: string) => void;
}

export function useQaChat(get: (key: string) => unknown): QaChat | null {
  const [snap, setSnap] = useState<ChatSnapshot | null>(() => {
    const first = readQaChatFixture(get);
    // reply 장면은 학생이 마지막으로 말한 상태에서 시작해야 입력 중 말풍선이 보인다.
    return first && get('qaChatScene') === 'reply'
      ? { ...first, messages: first.messages.slice(0, -1) }
      : first;
  });
  const sceneRef = useRef<unknown>(get('qaChatScene'));
  const scene = sceneRef.current;
  useEffect(() => {
    if (!snap) return;
    const at = (ms: number, f: (s: ChatSnapshot) => ChatSnapshot) =>
      setTimeout(() => setSnap((s) => (s ? f(s) : s)), ms);
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (scene === 'reply') {
      timers.push(at(SCENE_AT, (s) => ({ ...s, typingUntil: farFuture })));
      timers.push(
        at(SCENE_AT + 3500, (s) => ({
          ...s,
          messages: [
            ...s.messages,
            {
              id: 'r1',
              direction: 'out',
              body: '내일 퀴즈는 오전 10시 30분이에요.',
              ...base,
              created_at: nowIso(),
            },
          ],
        })),
      );
    }
    if (scene === 'card') {
      timers.push(
        at(SCENE_AT, (s) => ({
          ...s,
          tasks: [{ id: 't1', goal: '교내장학 신청', status: 'running', created_at: nowIso() }],
          steps: [{ id: 1, task_id: 't1', action: '학과 공지 확인', target: null, result: null }],
          approvals: [
            {
              id: 'a1',
              task_id: 't1',
              tier: 'confirm',
              action: 'submit',
              summary: '교내장학 신청서 제출',
              status: 'pending',
            },
          ],
        })),
      );
      timers.push(
        at(SCENE_AT + 3500, (s) => ({
          ...s,
          tasks: s.tasks.map((t) => ({ ...t, status: 'done', finished_at: nowIso() })),
          approvals: [],
        })),
      );
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);
  if (!snap) return null;
  return {
    snap,
    send: (text) =>
      new Promise((resolve) =>
        setTimeout(() => {
          setSnap((s) => ({
            ...s!,
            messages: [
              ...s!.messages,
              {
                id: `s${s!.messages.length}`,
                direction: 'in',
                body: text,
                ...base,
                created_at: nowIso(),
              },
            ],
          }));
          resolve();
        }, 350),
      ),
    respond: (approvalId) =>
      setSnap((s) => ({
        ...s!,
        approvals: s!.approvals.filter((a) => a.id !== approvalId),
        tasks: s!.tasks.map((t) =>
          t.status === 'waiting_approval' ? { ...t, status: 'running' } : t,
        ),
      })),
    autoSend: scene === 'send' ? SCENE_TEXT : null,
    autoSendAt: SCENE_AT,
  };
}
