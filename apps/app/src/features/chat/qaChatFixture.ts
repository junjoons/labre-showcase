// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(ChatScreen이 정적 분기로 require).
// launch arg `-qaChatFixture markdown|order|resultmd|empty|emptytyping …` 로 대화 화면에 고정 스냅샷을 그린다. 실제 학생 데이터 없음.
// D-621 `-qaChatCard hanyang-connect|naver-connect|custom-connect|fix-password|saved|dismissed|expired`(-qaRoute / 와 함께)는 계정 연결 카드 장면이다.
// D-623 `-qaChatCard plus-menu|picker|picker-address`는 입력창 + 메뉴와 사이트 고르기 시트 장면이다(Composer가 연다).
import { useEffect, useRef, useState } from 'react';
import type { ChatSnapshot, MessageRow } from '../../data/supabase/chatTypes';
import { QA_TASK_SNAPSHOTS } from './cards/qaTaskScene';
import {
  qaChatCardFixed,
  qaStepsFixed,
  qaStepsInitialScrollUp,
  qaStepsSeconds,
  readQaChatCard,
  readQaPickerScene,
  readQaSteps,
  stepsSnapshotAt,
  QA_STEPS_BASE_MS,
  type QaStepsArgs,
} from './steps/qaStepsScene';

export { readQaPickerScene };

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
  },
  // 마지막 학생 말풍선 아래에만 '읽음'
  read: { messages: readThread, tasks: [], approvals: [] },
  // 읽음 + 어시스턴트 쪽 '입력 중' 말풍선
  typing: {
    messages: readThread,
    tasks: [],
    approvals: [],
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
  },
};

// D-91 작업 진행·승인 장면. 가짜 데이터(실제 학생 데이터 없음). 단계 목록은 그리지 않는다(D-262).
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
const agentApproval = (action: string, summary: string) => ({
  id: 'a1',
  task_id: 't1',
  tier: 'approve',
  action,
  summary,
  status: 'pending',
});
Object.assign(SNAPSHOTS, QA_TASK_SNAPSHOTS);
SNAPSHOTS.task = {
  messages: agentMessages,
  tasks: [agentTask('running')],
  approvals: [],
};
SNAPSHOTS.approval = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [agentApproval('submit', '교내장학 신청서 제출')],
};
SNAPSHOTS.aiApproval = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [agentApproval('ai_submit', '회로이론 과제 1 보고서 제출')],
};
// D-243 새 모양 승인 카드: evidence 조각(워커 fieldsOf와 같은 칸)으로 무엇을·어디에·어떤 값으로를 채운다. 지어낸 값이다.
const evField = (key: string, label: string, value: string) => ({ key, label, value, hash: 'qa' });
SNAPSHOTS.approvalNew = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [
    {
      ...agentApproval('left_click', ''),
      summary: null,
      kinds: ['click'],
      fields: [
        evField('site', '어디에', 'scholarship.example.ac.kr'),
        evField('destination', '주소', 'https://scholarship.example.ac.kr/apply/2'),
        evField('target', '대상', '신청서 제출'),
        evField('value:e1', '학과', '융합전자공학부'),
        evField(
          'value:e2',
          '신청 사유',
          '가계 곤란으로 2학기 등록금 일부 지원을 신청합니다. 성적 증명서를 첨부했습니다.',
        ),
        evField('value:e3', '계좌 비밀번호', '••••'),
      ],
      changed: null,
      ai_submission: false,
    },
  ],
};
// 시켜도 항상 묻는 일: 왜 묻는지 한 줄이 카드 위쪽에 보인다
SNAPSHOTS.approvalAsk = {
  messages: agentMessages,
  tasks: [agentTask('waiting_approval')],
  approvals: [
    {
      ...agentApproval('left_click', ''),
      summary: null,
      kinds: ['click'],
      fields: [
        evField('site', '어디에', 'portal.example.ac.kr'),
        evField('target', '대상', '휴학 신청'),
        evField('value:e1', '휴학 학기', '2027년 1학기'),
        evField('value:e2', '사유', '군 입대'),
      ],
      changed: null,
      ai_submission: false,
    },
  ],
};
// 지시 허가로 카드 없이 한 일: 결과 카드 아래 코드 목록 + 진행 중 작업의 '지시하신 대로 진행' 단계
SNAPSHOTS.orderDone = {
  messages: [
    ...agentMessages,
    {
      id: 'g3',
      direction: 'out',
      body: [
        '교내장학 신청서를 냈어요. 접수 확인 메일은 내일 온대요.',
        '',
        '시키신 대로 승인 카드 없이 한 일:',
        '- 신청 · scholarship.example.ac.kr · "신청서 제출" · 넣은 값: 학과 융합전자공학부 · 3/4 10:07',
        '- 보내기 · mail.example.ac.kr · "보내기" · 3/4 10:09 · 끝나지 않음',
      ].join('\n'),
      card: {
        order_done: [
          {
            what: 'apply',
            site: 'scholarship.example.ac.kr',
            at: '2026-03-04T01:07:00Z',
            ok: true,
            values: 1,
          },
          {
            what: 'send',
            site: 'mail.example.ac.kr',
            at: '2026-03-04T01:09:00Z',
            ok: false,
            values: 0,
          },
        ],
      },
      card_ref: 'result:t1',
      created_at: '2026-03-04T01:10:00Z',
    },
    {
      id: 'g4',
      direction: 'in',
      body: '과제 3 보고서도 제출해 줘',
      ...base,
      created_at: '2026-03-04T01:20:00Z',
    },
  ],
  tasks: [
    { ...agentTask('done'), finished_at: '2026-03-04T01:10:00Z' },
    { id: 't2', goal: '과제 3 보고서 제출', status: 'running', created_at: '2026-03-04T01:20:05Z' },
  ],
  approvals: [
    {
      id: 'o1',
      task_id: 't2',
      tier: 'approve',
      action: 'left_click',
      summary: null,
      status: 'approved',
      basis: 'order',
      decided_at: '2026-03-04T01:23:00Z',
      order: { families: ['upload', 'submit'], ok: true },
    },
  ],
};
// 결정 뒤: 대기 승인이 빠지고(입력창 위 카드와 탭 바 내림이 풀림) 작업 카드가 이어진다.
SNAPSHOTS.approved = {
  messages: agentMessages,
  tasks: [agentTask('running')],
  approvals: [],
};
// D-262 넘겨받기 장면(넘겨받기 카드 v2). handoff: 손댈 화면이 살아 있음(phase requested: 연한 회색 행 + 다 했어요 글자 버튼).\n// handoffControlling: 같은 작업, 학생이 '내가 할게'를 누른 뒤(phase controlling, deadline_at null: 작은 캡슐 둘).\n// handoffStalled: 카드가 그려지지 않는 장면(시간이 지나 대기 상태, phase parked). 지어낸 값이다.
const humanApproval = (phase: string, deadline_at: string | null) => ({
  id: 'h1',
  task_id: 't1',
  tier: 'human',
  action: 'handoff',
  summary: '학생이 직접 해야 하는 단계입니다.',
  status: 'pending',
  phase,
  deadline_at,
});
SNAPSHOTS.handoff = {
  messages: agentMessages,
  tasks: [agentTask('waiting_human')],
  approvals: [humanApproval('requested', farFuture)],
};
SNAPSHOTS.handoffControlling = {
  messages: agentMessages,
  tasks: [agentTask('waiting_human')],
  approvals: [humanApproval('controlling', null)],
};
SNAPSHOTS.handoffStalled = {
  messages: agentMessages,
  tasks: [agentTask('waiting_human')],
  approvals: [humanApproval('parked', '2026-03-04T01:08:00Z')],
};

// D-194 답변 가독성 장면. 지어낸 과목·제목(실제 학생 데이터 없음).
// ui2: 새 표기 마감 카드(### 칩 줄) + 짧은 말. ui2old: 지금 서버 표기('[머리]' 줄). ui2model: 모델 말(굵게·번호 목록).
const UI2_NEW_CARD = [
  '이번 주 마감 6건이에요.',
  '',
  '### 📝 과제 · 2개',
  '- [회로이론 과제 3: 테브난 등가회로](https://lms.example.com/a/3) (~11/18(수) 23:59 · D-3)',
  '- [전자기학 보고서 2](https://lms.example.com/a/4) (~11/20(금) 23:59 · D-5)',
  '',
  '### 🎬 출결 영상 · 3개',
  '- 신호와시스템 10주차 [1차시](https://lms.example.com/v/1) · [2차시](https://lms.example.com/v/2) · [3차시](https://lms.example.com/v/3) (~11/23(월) 23:59 · D-8)',
  '',
  '### 📘 디지털논리설계\\(1\\)',
  '- [퀴즈 4 범위 공지](https://lms.example.com/n/9) (~11/19(목) 10:00 · D-4)',
].join('\n');
const UI2_OLD_DUE = [
  '이번 주 마감 3건이에요.',
  '',
  '[오늘]',
  '[회로이론 퀴즈 2](https://lms.example.com/q/2) · 회로이론 · 11/15(일) 23:59 · D-day',
  '',
  '[그 뒤]',
  '[전자기학 과제 1](https://lms.example.com/a/1) · 전자기학 · 11/20(금) 23:59 · D-5',
  '[신호와시스템 10주차 영상](https://lms.example.com/v/10) · 신호와시스템 · 11/23(월) 23:59 · D-8 · 영상 42분',
].join('\n');
const UI2_OLD_COURSE = [
  '과목별 마감이에요.',
  '',
  '[회로이론]',
  '[회로이론 과제 3](https://lms.example.com/a/3) · 11/18(수) 23:59 · D-3',
  '[회로이론 퀴즈 2](https://lms.example.com/q/2) · 11/19(목) 10:00 · D-4',
  '',
  '[디지털논리설계\\(1\\)]',
  '[실습 보고서 5](https://lms.example.com/a/5) · 11/21(토) 23:59 · D-6',
].join('\n');
const UI2_MODEL = [
  '**이번 주는 화요일이 제일 바빠요.** 순서대로 하면 이래요.',
  '',
  '1. 회로이론 과제 3을 먼저 끝내세요. 테브난 등가회로 문제가 길어서 하루는 잡는 게 좋아요.',
  '2. 수요일 저녁에 전자기학 보고서 초안을 쓰고',
  '3. 주말에 신호와시스템 영상 세 개를 몰아서 보면 돼요.',
  '',
  '퀴즈 범위는 [공지](https://lms.example.com/n/9)에 있어요.',
].join('\n');
const ui2Msg = (id: string, direction: 'in' | 'out', body: string, minute: number): MessageRow => ({
  id,
  direction,
  body,
  ...base,
  created_at: `2026-11-15T01:${String(minute).padStart(2, '0')}:00Z`,
  read_at: direction === 'in' ? `2026-11-15T01:${String(minute).padStart(2, '0')}:02Z` : null,
});
SNAPSHOTS.ui2 = {
  messages: [
    ui2Msg('u1', 'in', '이번 주 마감 알려줘', 10),
    ui2Msg('u2', 'out', UI2_NEW_CARD, 10),
    ui2Msg('u3', 'in', '고마워', 11),
    ui2Msg('u4', 'out', '언제든 물어보세요.', 11),
  ],
  tasks: [],
  approvals: [],
};
SNAPSHOTS.ui2old = {
  messages: [
    ui2Msg('o1', 'in', '이번 주 마감', 10),
    ui2Msg('o2', 'out', UI2_OLD_DUE, 10),
    ui2Msg('o3', 'in', '과목별로', 11),
    ui2Msg('o4', 'out', UI2_OLD_COURSE, 11),
  ],
  tasks: [],
  approvals: [],
};
SNAPSHOTS.ui2model = {
  messages: [
    ui2Msg('d1', 'in', '이번 주 어떻게 하면 좋을까', 10),
    ui2Msg('d2', 'out', UI2_MODEL, 10),
    ui2Msg('d3', 'in', '마감 목록도', 12),
    ui2Msg('d4', 'out', DEADLINES_REPLY, 12),
  ],
  tasks: [],
  approvals: [],
};

// D-236 말풍선 묶기 장면(두 답). 한 답의 말풍선 행이 0.2초 간격으로 저장된 모양이다.
const groupMsg = (id: string, direction: 'in' | 'out', body: string, sec: number): MessageRow => {
  const t = new Date(Date.parse('2026-11-18T03:00:00Z') + sec * 1000).toISOString();
  return { id, direction, body, ...base, created_at: t, read_at: direction === 'in' ? t : null };
};
SNAPSHOTS.group = {
  messages: [
    groupMsg('p1', 'in', '[실사용 대화 가림]', 0),
    groupMsg('p2', 'out', '[실사용 대화 가림]', 6),
    groupMsg('p3', 'out', '[실사용 대화 가림]', 6.2),
    groupMsg('p4', 'out', '[실사용 대화 가림]', 6.4),
    groupMsg('p5', 'in', '[실사용 대화 가림]', 60),
    groupMsg('p6', 'out', '[실사용 대화 가림]', 65),
    groupMsg('p7', 'out', '[실사용 대화 가림]', 65.2),
  ],
  tasks: [],
  approvals: [],
};

// D-257 실계정의 빈 대화(첫 말이 오기 전). empty는 점 없이, emptytyping은 입력 중 점을 띄운 채.
SNAPSHOTS.empty = { messages: [], tasks: [], approvals: [] };
SNAPSHOTS.emptytyping = { ...SNAPSHOTS.empty, typingUntil: farFuture };

// D-491 대화 안 마감 목록 카드(시연 장면 1). 지어낸 과목·제목(실제 학생 데이터 없음).
const DEADLINE_CARD_BODY = [
  '### ⏰ 지난 마감 · 1개',
  '- [과목D 과제 2](https://learning.hanyang.ac.kr/courses/101/assignments/201) (과목D · ~12/5(토) 23:59 · 지났어요)',
  '',
  '### 📅 오늘 · 2개',
  '- [회로이론 과제 3: 테브난 등가회로](https://learning.hanyang.ac.kr/courses/102/assignments/202) (회로이론 · ~12/8(화) 23:59 · D-day · 새로)',
  '- [퀴즈 4 범위 확인](https://learning.hanyang.ac.kr/courses/103/assignments/203) (디지털논리설계\\(1\\) · ~12/8(화) 18:00 · D-day)',
  '',
  '### 📅 내일 · 1개',
  '- [전자기학 보고서 2](https://learning.hanyang.ac.kr/courses/104/assignments/204) (전자기학 · ~12/9(수) 23:59 · D-1)',
  '',
  '### 📅 그 뒤 · 1개',
  '- [신호와시스템 12주차 강의](https://learning.hanyang.ac.kr/courses/105/modules/items/205) (신호와시스템 · ~12/12(토) 23:59 · D-4 · 영상 35분)',
  '',
  '외 2건',
  '',
  '3분 전에 받아 둔 목록이에요.',
].join('\n');

SNAPSHOTS.deadlineCard = {
  messages: [
    {
      id: 'dc1',
      direction: 'in',
      body: '이번 주 마감 알려줘',
      ...base,
      created_at: '2026-12-08T01:00:00Z',
      read_at: '2026-12-08T01:00:02Z',
    },
    {
      id: 'dc2',
      direction: 'out',
      body: '이번 주 마감 7건이에요.',
      ...base,
      created_at: '2026-12-08T01:00:05Z',
    },
    {
      id: 'dc3',
      direction: 'out',
      body: DEADLINE_CARD_BODY,
      card: null,
      card_ref: 'deadlines:2026-12-08:2026-12-14:이번 주',
      created_at: '2026-12-08T01:00:06Z',
    },
  ],
  tasks: [],
  approvals: [],
};

// D-492 알림 제안 카드(시연 장면 2: 일정 묻고 알림 넣기). 지어낸 과목·시각(실제 학생 데이터 없음).
SNAPSHOTS.offerCard = {
  messages: [
    {
      id: 'oc1',
      direction: 'in',
      body: '회로이론 퀴즈 언제야?',
      ...base,
      created_at: '2026-12-08T01:00:00Z',
      read_at: '2026-12-08T01:00:02Z',
    },
    {
      id: 'oc2',
      direction: 'out',
      body: '회로이론 퀴즈는 12/10(목) 오전 10시 30분이에요.',
      ...base,
      created_at: '2026-12-08T01:00:05Z',
    },
    {
      id: 'oc3',
      direction: 'out',
      body: '12/10(목) 08:00에 "회로이론 퀴즈" 알려 드릴까요?',
      card: {
        model_text: '{{when:oab23c}}에 "회로이론 퀴즈" 알려 드릴까요?',
        offer: {
          ref: 'oab23c',
          op: 'create',
          expires_at: farFuture,
        },
      },
      card_ref: null,
      created_at: '2026-12-08T01:00:06Z',
    },
  ],
  tasks: [],
  approvals: [],
};

// D-496 일정 등록 확인 카드(시연 장면 2: 학생이 말한 시험 일정 저장). 지어낸 과목·시각(실제 학생 데이터 없음).
SNAPSHOTS.deadlineSaved = {
  messages: [
    {
      id: 'ds1',
      direction: 'in',
      body: '신호와시스템 기말고사 12월 16일 오후 3시야, 일정에 넣어 줘',
      ...base,
      created_at: '2026-12-08T01:00:00Z',
      read_at: '2026-12-08T01:00:02Z',
    },
    {
      id: 'ds2',
      direction: 'out',
      body: '마감으로 적어 뒀어요: 신호와시스템 · 기말고사 · 12/16(수) 15:00',
      card: {
        type: 'deadline_saved',
        item_id: 'qa-item-final-1',
        title: '기말고사',
        course: '신호와시스템',
        due_at: '2026-12-16T06:00:00Z',
        time_unknown: false,
      },
      card_ref: 'deadline_saved:qa-item-final-1',
      created_at: '2026-12-08T01:00:05Z',
    },
  ],
  tasks: [],
  approvals: [],
};

// D-497 제출 확인 카드(시연 장면 3: 과제 제출 여부 확인). 지어낸 과목·시각(실제 학생 데이터 없음).
SNAPSHOTS.submissionsCard = {
  messages: [
    {
      id: 'sb1',
      direction: 'in',
      body: '이번 주 과제 다 냈는지 확인해 줘',
      ...base,
      created_at: '2026-12-08T01:00:00Z',
      read_at: '2026-12-08T01:00:02Z',
    },
    {
      id: 'sb2',
      direction: 'out',
      body: '3건 중 1건은 제출했고 2건은 아직 미제출이에요.',
      card: {
        submissions: [
          {
            item_id: 'qa-sub-1',
            title: '회로이론 과제 3',
            course: '회로이론',
            due_at: '2026-12-08T14:59:00Z',
            submitted: true,
            submitted_at: '2026-12-07T12:30:00Z',
          },
          {
            item_id: 'qa-sub-2',
            title: '과목D 과제 2',
            course: '과목D',
            due_at: '2026-12-05T14:59:00Z',
            submitted: false,
            submitted_at: null,
          },
          {
            item_id: 'qa-sub-3',
            title: '전자기학 보고서 2',
            course: '전자기학',
            due_at: '2026-12-10T14:59:00Z',
            submitted: false,
            submitted_at: null,
          },
        ],
      },
      card_ref: null,
      created_at: '2026-12-08T01:00:05Z',
    },
  ],
  tasks: [],
  approvals: [],
};

export function readQaChatFixture(get: (key: string) => unknown): ChatSnapshot | null {
  const name = get('qaChatFixture');
  return typeof name === 'string' ? (SNAPSHOTS[name] ?? null) : null;
}

// launch arg `-qaComposer focus|one|multi|sent`: 입력칸을 포커스한 채로 연다(one은 한 줄, multi는 세 줄 글을 미리 채움).
// sent(D-237 재현): 두 줄로 줄바꿈되는 긴 글을 채우고 1.5초 뒤 스스로 보낸다. 보낸 직후 빈 입력창이 한 줄 높이(composerMetrics.min)여야 한다.
export function readQaComposer(
  get: (key: string) => unknown,
): { text: string; autoSend?: boolean } | null {
  const v = get('qaComposer');
  if (v === 'focus') return { text: '' };
  if (v === 'sent')
    return {
      text: '[실사용 대화 가림]',
      autoSend: true,
    };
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
SNAPSHOTS.long = { messages: longThread, tasks: [], approvals: [] };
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
  /** D-626 -qaChatAccounts: 서버가 받은 것처럼 행 하나를 대화 끝에 붙인다(Realtime 삽입 흉내) */
  append: (row: ChatSnapshot['messages'][number]) => void;
  /** D-545 -qaStepsFixture 장면의 고정 시계(ms). 그 장면이 아니면 null */
  stepsNowMs: number | null;
  /** D-545 -qaStepsOpen 1: 끝난 접힘 줄을 펼친 채로 시작 */
  stepsOpen: boolean;
  /** D-568 장면을 열 때 목록을 위로 올려 둘 길이(pt). 0이면 올리지 않는다 */
  scrollUp: number;
}

export function useQaChat(get: (key: string) => unknown): QaChat | null {
  // D-545: 기존 -qaChatFixture가 있으면 그쪽이 먼저다(이름이 겹치지 않아 둘이 같이 오는 일은 없다).
  const [steps] = useState<QaStepsArgs | null>(() =>
    readQaChatFixture(get) === null ? readQaSteps(get) : null,
  );
  // D-621 -qaChatCard: 계정 연결 카드 고정 장면. 위 둘이 없을 때만 읽는다.
  const [card] = useState(() =>
    readQaChatFixture(get) === null && steps === null ? readQaChatCard(get) : null,
  );
  const [cardFixed] = useState(() => (card ? qaChatCardFixed(card) : null));
  const [stepsNowMs, setStepsNowMs] = useState<number | null>(() => {
    if (cardFixed) return cardFixed.nowMs;
    const f = steps ? qaStepsFixed(steps) : null;
    return f ? f.nowMs : steps ? QA_STEPS_BASE_MS : null;
  });
  const [snap, setSnap] = useState<ChatSnapshot | null>(() => {
    if (cardFixed) return cardFixed.snap;
    if (steps)
      return steps.at === null ? stepsSnapshotAt(steps.scene, 0) : qaStepsFixed(steps)!.snap;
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
  // D-545 실시간 재생: 시안 시각 ÷ 배속마다 그 시점의 행·말풍선·카드로 갈아 끼운다(Realtime 행이 하나씩 들어온 것과 같은 결과).
  useEffect(() => {
    if (!steps || steps.at !== null) return;
    const timers = qaStepsSeconds(steps.scene)
      .filter((sec) => sec > 0)
      .map((sec) =>
        setTimeout(
          () => {
            setSnap(stepsSnapshotAt(steps.scene, sec));
            setStepsNowMs(QA_STEPS_BASE_MS + Math.round(sec * 1000));
          },
          (sec * 1000) / steps.speed,
        ),
      );
    return () => timers.forEach(clearTimeout);
  }, [steps]);
  if (!snap) return null;
  return {
    stepsNowMs,
    stepsOpen: steps?.open ?? false,
    scrollUp: steps ? qaStepsInitialScrollUp(steps) : 0,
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
    append: (row) => setSnap((s) => (s ? { ...s, messages: [...s.messages, row] } : s)),
    autoSend: scene === 'send' ? SCENE_TEXT : null,
    autoSendAt: SCENE_AT,
  };
}
