// QA 빌드(EXPO_PUBLIC_QA=1) 전용(D-545). 일반 번들에는 들어가지 않는다(ChatScreen이 qaChatFixture를 정적 분기로 require).
// launch arg `-qaStepsFixture 1|2|3|4`로 확정 시안 안 A의 장면 1~4를 고정 데이터·고정 시계로 그린다. 지어낸 값뿐(실제 학생 데이터 없음).
//   -qaStepsAt <초|end>  그 장면 시작 후 몇 초 시점으로 고정(end는 마지막까지). 없으면 실시간 재생
//   -qaStepsSpeed N      실시간 재생 배속(기본 1)
//   -qaStepsOpen 1       끝난 접힘 줄을 펼친 상태로 시작
// 줄에는 코드가 쓴 사실만 둔다: 행의 문자열 칸은 닫힌 코드 모양(label·state)뿐이고 모델 글·도구 인자·학번은 없다.
import { schoolLoginResultBody } from '../../../../../../packages/shared/src/index';
import type { ApprovalRow, ChatSnapshot, MessageRow } from '../../../data/supabase/chatTypes';
import type { WorkStepKind, WorkStepRow } from '../../../data/supabase/workSteps';

/** 이 날 01:00:00Z가 모든 장면의 0초(다른 QA 장면과 같은 날). */
export const QA_STEPS_BASE_MS = Date.parse('2026-12-08T01:00:00Z');

/** 확정 시안이 그려진 날(12/07 같은 시각). 일정 등록 카드의 D-day 계산 기준: 12/10 마감이 시안과 같은 D-3으로 나온다. */
export const QA_STEPS_CARD_NOW_MS = Date.parse('2026-12-07T01:00:00Z');

/**
 * 장면 3 끝(로그인 카드 도착 뒤)에서 처음 열 때 목록을 위로 올려 둘 길이(pt). 실제 로그인 카드가 시안보다 길어
 * 한 일 목록이 화면 위로 밀리므로, 목록·말풍선이 카드 윗부분과 함께 보이게 맞춘다(D-568 S08, QA 빌드 전용).
 */
export const QA_STEPS_SCENE3_SCROLL_UP = 260;

export function qaStepsInitialScrollUp(args: QaStepsArgs): number {
  if (args.scene !== 3 || args.at === null) return 0;
  return args.at === 'end' || args.at >= 8.5 ? QA_STEPS_SCENE3_SCROLL_UP : 0;
}

export type QaStepsSceneNo = 1 | 2 | 3 | 4;

export interface QaStepsArgs {
  scene: QaStepsSceneNo;
  /** 고정 시점(초) 또는 'end'. 없거나 잘못되면 null(실시간 재생). */
  at: number | 'end' | null;
  speed: number;
  open: boolean;
}

const asNumber = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** launch arg 읽기(readQaChatFixture와 같이 get(key) 주입). 장면 번호가 없거나 잘못되면 null. 던지지 않는다. */
export function readQaSteps(get: (key: string) => unknown): QaStepsArgs | null {
  const scene = asNumber(get('qaStepsFixture'));
  if (scene === null || !Number.isInteger(scene) || scene < 1 || scene > 4) return null;
  const rawAt = get('qaStepsAt');
  const at = rawAt === 'end' ? 'end' : asNumber(rawAt);
  const speed = asNumber(get('qaStepsSpeed'));
  const open = get('qaStepsOpen');
  return {
    scene: scene as QaStepsSceneNo,
    at: at === 'end' || (at !== null && at >= 0) ? at : null,
    speed: speed !== null && speed > 0 ? speed : 1,
    open: open === 1 || open === '1',
  };
}

interface TimedStep {
  sec: number;
  row: Omit<WorkStepRow, 'id' | 'at'>;
}
interface TimedMessage {
  sec: number;
  msg: Omit<MessageRow, 'created_at'>;
}
interface SceneData {
  steps: TimedStep[];
  messages: TimedMessage[];
  approvals: Array<{ sec: number; approval: ApprovalRow }>;
}

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NO_CARD = { card: null, card_ref: null } as const;

const iso = (sec: number): string =>
  new Date(QA_STEPS_BASE_MS + Math.round(sec * 1000)).toISOString();

const STUDENT_MSG = 1;
const mk =
  (sceneNo: number, ref: string, steps: TimedStep[]) =>
  (
    turnNo: number,
    turnKind: 'student' | 'event',
    sec: number,
    kind: WorkStepKind,
    label: string | null,
    extra: { state?: string; count?: number; source?: WorkStepRow['source_kind'] } = {},
  ) => {
    const turn = steps.filter((s) => s.row.turn_id === uuid(sceneNo * 100 + turnNo)).length;
    steps.push({
      sec,
      row: {
        work_ref: ref,
        ask_ref: null,
        turn_id: uuid(sceneNo * 100 + turnNo),
        turn_kind: turnKind,
        step_no: turn + 1,
        kind,
        label,
        state: extra.state ?? null,
        item_count: extra.count ?? null,
        source_kind: extra.source ?? 'lms',
        in_message_id: null,
        task_id: null,
      },
    });
  };

const studentMsg = (sceneNo: number, body: string): TimedMessage => ({
  sec: 0,
  msg: {
    id: uuid(sceneNo * 100 + STUDENT_MSG + 50),
    direction: 'in',
    body,
    ...NO_CARD,
    read_at: iso(2),
  },
});
const labreMsg = (
  sceneNo: number,
  n: number,
  sec: number,
  body: string,
  card: unknown = null,
  cardRef: string | null = null,
): TimedMessage => ({
  sec,
  msg: { id: uuid(sceneNo * 100 + 60 + n), direction: 'out', body, card, card_ref: cardRef },
});

const refOf = (sceneNo: number): string => `m:${uuid(sceneNo * 100 + STUDENT_MSG + 50)}`;

function scene1(): SceneData {
  const steps: TimedStep[] = [];
  const add = mk(1, refOf(1), steps);
  add(1, 'student', 2.4, 'tool_call', 'request_login');
  add(1, 'student', 4.4, 'tool_result', 'request_login', { state: 'ok' });
  add(1, 'student', 4.4, 'tool_call', 'read_lms');
  add(1, 'student', 6.4, 'tool_result', 'read_lms', { state: 'ok', count: 3 });
  add(1, 'student', 12.4, 'wait', 'wait.background_read', { source: 'system' });
  add(2, 'event', 34.4, 'arrival', 'arrival.lms_read');
  add(2, 'event', 36.0, 'tool_call', 'add_deadline', { source: 'task' });
  add(2, 'event', 38.0, 'tool_result', 'add_deadline', { state: 'ok', count: 1, source: 'task' });
  add(2, 'event', 38.6, 'done', 'done.answered', { source: 'system' });
  return {
    steps,
    messages: [
      studentMsg(1, '과목A 기말고사 공지 찾아서 일정 등록해줘'),
      labreMsg(1, 1, 2.0, '과목A 공지에서 찾아볼게요.'),
      labreMsg(
        1,
        2,
        41.4,
        '12/10(목) 16:00 기말고사를 일정에 등록했어요. 장소는 1공학관 208·305호예요.',
        {
          type: 'deadline_saved',
          item_id: 'qa-item-final-2',
          title: '기말고사',
          course: '과목A',
          due_at: '2026-12-10T07:00:00Z',
          time_unknown: false,
        },
        'deadline_saved:qa-item-final-2',
      ),
    ],
    approvals: [],
  };
}

function scene2(): SceneData {
  const steps: TimedStep[] = [];
  const add = mk(2, refOf(2), steps);
  add(1, 'student', 0.8, 'tool_call', 'check_deadlines');
  add(1, 'student', 2.4, 'tool_result', 'check_deadlines', { state: 'ok', count: 3 });
  add(1, 'student', 2.4, 'tool_call', 'read_lms');
  add(1, 'student', 8.2, 'tool_result', 'read_lms', { state: 'ok', count: 1 });
  add(1, 'student', 8.8, 'done', 'done.answered', { source: 'system' });
  return {
    steps,
    messages: [
      studentMsg(2, '공과목C 과제 냈는지 확인해줘'),
      labreMsg(
        2,
        1,
        11.3,
        '네, 14주 실습과제는 12/4(금) 14:37에 냈어요.',
        {
          submissions: [
            {
              item_id: 'qa-sub-14',
              title: '14주 실습과제',
              course: '공과목C',
              due_at: '2026-12-05T14:59:00Z',
              submitted: true,
              submitted_at: '2026-12-04T05:37:00Z',
            },
          ],
        },
        null,
      ),
    ],
    approvals: [],
  };
}

const MATERIAL_ASK = '과목A 기출문제 올라왔는지 강의자료 열어 봐줘';
// 시안 장면 3의 '보안 로그인 · 다시 연결하기' 카드(앱의 학교 계정 연결 카드 fix_item 모양). 지어낸 카드 번호다.
const LOGIN_CARD_ID = uuid(3 * 100 + 90);

function scene3(): SceneData {
  const steps: TimedStep[] = [];
  const add = mk(3, refOf(3), steps);
  add(1, 'student', 0.8, 'tool_call', 'search_lms');
  add(1, 'student', 2.6, 'tool_result', 'search_lms', { state: 'ok', count: 12 });
  add(1, 'student', 2.6, 'tool_call', 'open_lms');
  add(1, 'student', 6.0, 'tool_result', 'open_lms', { state: 'error' });
  add(1, 'student', 6.4, 'blocked', 'blocked.login_required', {
    state: 'waiting_student',
    source: 'system',
  });
  return {
    steps,
    messages: [
      studentMsg(3, MATERIAL_ASK),
      labreMsg(3, 1, 8.2, '학교 로그인이 풀려서 파일을 못 열었어요. 다시 연결해 주세요.'),
      labreMsg(
        3,
        2,
        8.5,
        '',
        {
          type: 'school_login',
          site: 'hanyang',
          card_id: LOGIN_CARD_ID,
          expires_at: '2026-12-08T01:10:00Z',
          variant: 'fix_item',
        },
        `school_login:${LOGIN_CARD_ID}`,
      ),
    ],
    approvals: [],
  };
}

// 시안 장면 4의 승인 카드: 무엇 '강의자료 파일 열기'·어디 learning.hanyang.ac.kr·과목 과목A(지어낸 값). 작업 행은 없는 학생 차례라 task_id는 비움.
const evField = (key: string, label: string, value: string) => ({ key, label, value, hash: 'qa' });
const QA_APPROVAL: ApprovalRow = {
  id: 'a1',
  task_id: null,
  tier: 'approve',
  action: 'left_click',
  summary: '강의자료 파일 열기',
  status: 'pending',
  kinds: [],
  fields: [
    evField('site', '어디에', 'learning.hanyang.ac.kr'),
    evField('value:e1', '과목', '과목A'),
  ],
  changed: null,
  ai_submission: false,
};

function scene4(): SceneData {
  const steps: TimedStep[] = [];
  const add = mk(4, refOf(4), steps);
  // 머리 줄이 시안처럼 '한 일 2'가 되려면 승인 전 흐린 줄(세지 않음) 앞에 끝난 도구가 둘이어야 한다.
  add(1, 'student', 0.2, 'tool_call', 'request_login');
  add(1, 'student', 0.7, 'tool_result', 'request_login', { state: 'ok' });
  add(1, 'student', 0.8, 'tool_call', 'search_lms');
  add(1, 'student', 2.6, 'tool_result', 'search_lms', { state: 'ok', count: 12 });
  add(1, 'student', 2.6, 'tool_call', 'open_lms');
  add(1, 'student', 3.4, 'blocked', 'blocked.approval_wait', {
    state: 'waiting_approval',
    source: 'system',
  });
  return {
    steps,
    messages: [studentMsg(4, MATERIAL_ASK)],
    approvals: [{ sec: 3.4, approval: QA_APPROVAL }],
  };
}

const BUILD: Record<QaStepsSceneNo, () => SceneData> = {
  1: scene1,
  2: scene2,
  3: scene3,
  4: scene4,
};

/** 장면의 사건 시각(초, 오름차순·중복 없음, 0 포함). 실시간 재생이 이 시각마다 스냅샷을 갈아 끼운다. */
export function qaStepsSeconds(scene: QaStepsSceneNo): number[] {
  const d = BUILD[scene]();
  const all = [
    0,
    ...d.steps.map((s) => s.sec),
    ...d.messages.map((m) => m.sec),
    ...d.approvals.map((a) => a.sec),
  ];
  return [...new Set(all)].sort((a, b) => a - b);
}

/** 장면 데이터를 그 시점까지(at ≤ 시점)로 잘라 스냅샷으로. 'end'는 전부. 행 id는 시각순 1부터. */
function snapshotOf(d: SceneData, at: number | 'end'): ChatSnapshot {
  const upto = (sec: number) => at === 'end' || sec <= at;
  // 행 id는 장면 전체에서 시각순(같은 시각은 적은 순)으로 1부터 매겨, 자르는 시점과 상관없이 같다.
  const workSteps: WorkStepRow[] = d.steps
    .map((s, i) => ({ ...s, i }))
    .sort((a, b) => a.sec - b.sec || a.i - b.i)
    .map((s, id) => ({ sec: s.sec, row: { ...s.row, id: id + 1, at: iso(s.sec) } }))
    .filter((s) => upto(s.sec))
    .map((s) => s.row);
  return {
    messages: d.messages
      .filter((m) => upto(m.sec))
      .map((m) => ({ ...m.msg, created_at: iso(m.sec) })),
    tasks: [],
    approvals: d.approvals.filter((a) => upto(a.sec)).map((a) => a.approval),
    workSteps,
  };
}

/** 그 시점까지(at ≤ 시점)의 행·말풍선·대기 승인. 'end'는 전부. 행 id는 시각순 1부터. */
export function stepsSnapshotAt(scene: QaStepsSceneNo, at: number | 'end'): ChatSnapshot {
  return snapshotOf(BUILD[scene](), at);
}

/** 고정 시각 장면: 스냅샷과 시계(nowMs)·펼침 여부. at이 없으면 null(실시간 재생). */
export function qaStepsFixed(
  args: QaStepsArgs,
): { snap: ChatSnapshot; nowMs: number; open: boolean } | null {
  if (args.at === null) return null;
  const sec = args.at === 'end' ? qaStepsSeconds(args.scene).at(-1)! : args.at;
  return {
    snap: stepsSnapshotAt(args.scene, args.at),
    nowMs: QA_STEPS_BASE_MS + Math.round(sec * 1000),
    open: args.open,
  };
}

// ---- D-621 -qaChatCard <이름>: 계정 연결 카드 장면(QA 빌드 전용, -qaRoute / 로 연다) ----
// 고정 데이터·고정 시계. 가짜 값만 있다(실제 학생 데이터·실제 계정 없음). 카드·결과 행은 서버가 올린 것과 같은 모양이다.

export const QA_CHAT_CARD_NAMES = [
  'hanyang-connect',
  'naver-connect',
  'custom-connect',
  'fix-password',
  'saved',
  'dismissed',
  'expired',
  // D-623 입력창 + 메뉴와 사이트 고르기 시트 장면(대화에 마감 이야기 둘, 메뉴·시트는 Composer가 연다)
  'plus-menu',
  'picker',
  'picker-address',
] as const;
export type QaChatCardName = (typeof QA_CHAT_CARD_NAMES)[number];

/** launch arg 읽기. 목록에 없는 이름이나 문자열이 아닌 값은 null이고 던지지 않는다 */
export function readQaChatCard(get: (key: string) => unknown): QaChatCardName | null {
  const v = get('qaChatCard');
  return typeof v === 'string' && (QA_CHAT_CARD_NAMES as readonly string[]).includes(v)
    ? (v as QaChatCardName)
    : null;
}

const CARD_SCENE_NO: Record<QaChatCardName, number> = {
  'hanyang-connect': 5,
  'naver-connect': 6,
  'custom-connect': 7,
  'fix-password': 8,
  saved: 9,
  dismissed: 10,
  expired: 11,
  'plus-menu': 12,
  picker: 13,
  'picker-address': 14,
};

/** D-623 Composer가 여는 장면: 메뉴가 열린 채 / 시트 / 주소 입력 상태(가짜 링크가 입력됨) */
export const QA_PICKER_SCENES = ['plus-menu', 'picker', 'picker-address'] as const;
export type QaPickerScene = (typeof QA_PICKER_SCENES)[number];
export const QA_PICKER_FAKE_LINK = 'https://www.dbpia.co.kr/member/login?ret=%2Fpd';

export function readQaPickerScene(get: (key: string) => unknown): QaPickerScene | null {
  const name = readQaChatCard(get);
  return name !== null && (QA_PICKER_SCENES as readonly string[]).includes(name)
    ? (name as QaPickerScene)
    : null;
}

const cardId = (sceneNo: number): string => uuid(sceneNo * 100 + 90);
const cardRef = (sceneNo: number): string => `school_login:${cardId(sceneNo)}`;
const CARD_OPEN_UNTIL = '2026-12-08T01:30:00Z';

const loginCard = (
  sceneNo: number,
  extra: Record<string, unknown>,
  expiresAt = CARD_OPEN_UNTIL,
) => ({
  type: 'school_login',
  card_id: cardId(sceneNo),
  expires_at: expiresAt,
  ...extra,
});

/** 학생 앱이 카드를 처리하고 올리는 결과 행(direction in). 말풍선으로는 그려지지 않는다 */
const resultMsg = (sceneNo: number, result: 'saved' | 'cancelled', sec: number): TimedMessage => ({
  sec,
  msg: {
    id: uuid(sceneNo * 100 + 80),
    direction: 'in',
    body: schoolLoginResultBody(result, 'hanyang'),
    card: { type: 'school_login_result', card_id: cardId(sceneNo), result },
    card_ref: `school_login_result:${cardId(sceneNo)}`,
    read_at: iso(sec),
  },
});

function cardSceneData(name: QaChatCardName): { data: SceneData; nowSec: number } {
  const no = CARD_SCENE_NO[name];
  const steps: TimedStep[] = [];
  const add = mk(no, refOf(no), steps);
  const messages: TimedMessage[] = [];
  const scene = { steps, messages, approvals: [] } satisfies SceneData;
  switch (name) {
    case 'hanyang-connect':
      add(1, 'student', 0.8, 'tool_call', 'read_lms');
      add(1, 'student', 3.0, 'tool_result', 'read_lms', { state: 'error' });
      add(1, 'student', 3.4, 'blocked', 'blocked.no_login_saved', {
        state: 'waiting_student',
        source: 'system',
      });
      messages.push(
        studentMsg(no, '이번 주 과제 마감 알려줘'),
        labreMsg(
          no,
          1,
          5.2,
          '학교 계정이 아직 연결되지 않아 과제를 못 읽었어요. 아래에서 한 번만 연결해 주세요.',
        ),
        labreMsg(no, 2, 5.5, '', loginCard(no, { site: 'hanyang' }), cardRef(no)),
      );
      return { data: scene, nowSec: 5.5 };
    case 'naver-connect':
      messages.push(
        studentMsg(no, '네이버 계정 연결해줘'),
        labreMsg(no, 1, 2.0, '아래에서 연결해 주세요.'),
        labreMsg(no, 2, 2.3, '', loginCard(no, { site: 'naver', by: 'student' }), cardRef(no)),
      );
      return { data: scene, nowSec: 2.3 };
    case 'custom-connect':
      messages.push(
        studentMsg(no, 'dbpia.co.kr 계정 연결해줘'),
        labreMsg(no, 1, 2.0, '아래에서 연결해 주세요.'),
        labreMsg(
          no,
          2,
          2.3,
          '',
          loginCard(no, { site: 'custom', origin: 'https://dbpia.co.kr', by: 'student' }),
          cardRef(no),
        ),
      );
      return { data: scene, nowSec: 2.3 };
    case 'fix-password':
      add(1, 'student', 0.8, 'tool_call', 'search_lms');
      add(1, 'student', 2.6, 'tool_result', 'search_lms', { state: 'ok', count: 12 });
      add(1, 'student', 2.6, 'tool_call', 'open_lms');
      add(1, 'student', 6.0, 'tool_result', 'open_lms', { state: 'error' });
      add(1, 'student', 6.4, 'blocked', 'blocked.bad_password', {
        state: 'waiting_student',
        source: 'system',
      });
      messages.push(
        studentMsg(no, MATERIAL_ASK),
        labreMsg(
          no,
          1,
          8.2,
          '학교 비밀번호가 맞지 않아 로그인을 멈췄어요. 바꾸셨다면 새 비밀번호만 넣어 주세요.',
        ),
        labreMsg(
          no,
          2,
          8.5,
          '',
          loginCard(no, { site: 'hanyang', variant: 'fix_password' }),
          cardRef(no),
        ),
      );
      return { data: scene, nowSec: 8.5 };
    case 'saved':
      messages.push(
        studentMsg(no, '이번 주 과제 마감 알려줘'),
        labreMsg(no, 1, 2.0, '학교 계정이 아직 연결되지 않았어요. 아래에서 한 번만 연결해 주세요.'),
        labreMsg(no, 2, 2.3, '', loginCard(no, { site: 'hanyang' }), cardRef(no)),
        resultMsg(no, 'saved', 12.0),
      );
      add(1, 'student', 13.0, 'tool_call', 'request_login');
      add(1, 'student', 15.0, 'tool_result', 'request_login', { state: 'ok' });
      add(1, 'student', 15.0, 'tool_call', 'check_deadlines');
      return { data: scene, nowSec: 15.0 };
    case 'dismissed':
      messages.push(
        studentMsg(no, '이번 주 과제 마감 알려줘'),
        labreMsg(no, 1, 2.0, '학교 계정이 아직 연결되지 않았어요. 아래에서 한 번만 연결해 주세요.'),
        labreMsg(no, 2, 2.3, '', loginCard(no, { site: 'hanyang' }), cardRef(no)),
        resultMsg(no, 'cancelled', 9.0),
      );
      return { data: scene, nowSec: 9.0 };
    case 'expired':
      messages.push(
        studentMsg(no, '이번 주 과제 마감 알려줘'),
        labreMsg(no, 1, 2.0, '학교 계정이 아직 연결되지 않았어요. 아래에서 한 번만 연결해 주세요.'),
        labreMsg(no, 2, 2.3, '', loginCard(no, { site: 'hanyang' }, iso(600)), cardRef(no)),
      );
      return { data: scene, nowSec: 900 };
    case 'plus-menu':
    case 'picker':
    case 'picker-address':
      messages.push(
        studentMsg(no, '이번 주 마감 알려줘'),
        labreMsg(no, 1, 2.0, '이번 주 마감은 3건이에요. 회로이론 퀴즈가 가장 급해요.'),
      );
      return { data: scene, nowSec: 2.0 };
  }
}

/** -qaChatCard 장면: 스냅샷과 고정 시계(nowMs). 시계는 카드 만료·'한 일' 시간 계산에 쓰인다 */
export function qaChatCardFixed(name: QaChatCardName): { snap: ChatSnapshot; nowMs: number } {
  const { data, nowSec } = cardSceneData(name);
  return { snap: snapshotOf(data, 'end'), nowMs: QA_STEPS_BASE_MS + Math.round(nowSec * 1000) };
}
