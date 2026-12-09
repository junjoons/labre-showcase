import type { OfferKind } from '../policy';

// 대화 담당이 일을 맡았을 때 워커가 올리는 확인 말풍선 하나(D-52). 목표는 진행 카드가 보여 주므로 되풀이하지 않는다.
// 모델 글이 아니라 내부 id가 끼지 않는다. D-103부터 같은 응답에 모델의 시작 줄이 없을 때(또는 그 말이 검사에서 버려졌을 때)만 쓴다.

export function taskAcceptedText(): string {
  return '네, 바로 볼게요.';
}

// 체험 모드(D-114). 체험 학생(profiles.demo)의 작업은 러너가 열지 않고 이 한 줄로 끝낸다. 학교 계정이 없어 웹 작업을 맡길 수 없다.
export const DEMO_TASK_REPLY = '체험 모드에서는 웹 작업을 맡길 수 없어요.';

// 테스트 범위 스위치(D-115, LABRE_TASKS_MODE). 학생 화면에 나가는 고정 문장이다. 숫자는 코드가 채운다(규칙 6).

/** off 모드에서 그래도 생긴 에이전트 작업(옛 메시지, 앱 직접 쓰기)을 러너가 세션 없이 끝낼 때의 결과 카드 */
export const TASKS_OFF_REPLY =
  '지금 테스트 기간이라 웹 작업 맡기기는 꺼져 있어요. 마감·출결 질문은 그대로 돼요.';

/** 웹 작업을 맡길 수 있는지(D-146). open의 left는 하루 건수 제한이 있을 때만 오늘 남은 건수 */
export type WebTaskState =
  { state: 'open'; left?: number } | { state: 'used_up' } | { state: 'off' };

/**
 * 학생 턴마다 상황 메모(<labre_note>)에 싣는 웹 작업 사실 한 줄(D-146, D-115의 off 맥락 줄을 옮겨 합침). 학생에게 보이지 않는다.
 * 메모가 마침표로 이으므로 끝 부호를 붙이지 않는다. 남은 건수가 이상한 값(무한·음수·NaN)이면 건수 없이 쓴다
 */
export function webTaskLine(s: WebTaskState): string {
  if (s.state === 'off') return '웹 작업: 지금은 맡길 수 없어요';
  if (s.state === 'used_up') return '웹 작업: 오늘 맡길 수 있는 건수를 다 썼어요';
  const n = s.left;
  return n !== undefined && Number.isSafeInteger(n) && n >= 0
    ? `웹 작업: 맡길 수 있어요(오늘 ${n}건 남음)`
    : '웹 작업: 맡길 수 있어요';
}

/** capped 모드에서 작업당 Anthropic 상한에 닿아 루프를 멈췄을 때의 결과 카드. steps는 지금까지 한 단계 수 */
export function taskCostCapText(steps: number): string {
  const n = Number.isSafeInteger(steps) && steps >= 0 ? steps : 0;
  return `비용 상한에 닿아 여기서 멈췄어요. 지금까지 ${n}단계를 했어요.`;
}

/** capped 모드에서 학생의 오늘(서울 날짜) 웹 작업 수가 상한에 닿아 새 작업을 만들지 않을 때 */
export function taskDailyCapText(limit: number): string {
  const n = Number.isSafeInteger(limit) && limit >= 0 ? limit : 0;
  return `오늘 맡길 수 있는 웹 작업 ${n}건을 다 썼어요. 밤 12시에 다시 열려요. 마감·출결 질문은 그대로 돼요.`;
}

// ── 진행의 말(D-166, 재설계 3.2 (d)) ─────────────────────────────────────────────
// 맡긴 일이 어디까지 됐는지 task_status 결과에 싣는 사람 말 재료(stage_say). 모델이 "아직?"에 이 글로 답한다. 단계 기록의 동작 종류와 페이지 종류를
// 코드가 고정 문장으로 바꾼 것이라 주소·웹 글·내부 상태 말(대기 중, 시작 전, 단계)이 없다

/** 맡긴 일이 있는 페이지 종류. 주소에서 코드가 정한다(runner/task-wait.ts taskPlaceOf) */
export const TASK_PLACES = [
  'grades',
  'assignments',
  'submission',
  'syllabus',
  'notices',
  'discussions',
  'files',
  'modules',
  'quizzes',
  'pages',
  'inbox',
  'course',
  'site',
] as const;
export type TaskPlace = (typeof TASK_PLACES)[number];

/** 페이지 종류의 이름과 그 뒤 목적격 조사 */
const PLACE_WORD: Record<TaskPlace, [string, '을' | '를']> = {
  grades: ['성적 페이지', '를'],
  assignments: ['과제 페이지', '를'],
  submission: ['제출물 페이지', '를'],
  syllabus: ['강의계획서', '를'],
  notices: ['공지', '를'],
  discussions: ['토론 게시판', '을'],
  files: ['강의 자료', '를'],
  modules: ['주차별 학습 목록', '을'],
  quizzes: ['퀴즈 페이지', '를'],
  pages: ['강의 페이지', '를'],
  inbox: ['받은 메시지', '를'],
  course: ['과목 홈', '을'],
  site: ['학교 사이트', '를'],
};

export type TaskStage =
  | { kind: 'queued' }
  | { kind: 'starting' }
  | { kind: 'waiting_approval' }
  | { kind: 'waiting_human' }
  /** 마지막 단계가 그 페이지로 들어가기였다 */
  | { kind: 'entered'; place: TaskPlace }
  /** 마지막 단계가 그 페이지에서 읽기·찾기·누르기였다 */
  | { kind: 'looking'; place: TaskPlace };

export function taskStageSay(stage: TaskStage): string {
  switch (stage.kind) {
    case 'queued':
      return '방금 맡겨서 이제 시작해요.';
    case 'starting':
      return '이제 막 찾기 시작했어요.';
    case 'waiting_approval':
      return '승인해 주시길 기다리고 있어요.';
    case 'waiting_human':
      return '화면에서 확인해 주시길 기다리고 있어요.';
    case 'entered':
      return `${PLACE_WORD[stage.place][0]}까지 들어갔어요.`;
    case 'looking': {
      const [word, josa] = PLACE_WORD[stage.place];
      return `${word}${josa} 보고 있어요.`;
    }
  }
}

// ── 카드 없이 한 일(결정 10 지시 허가, D-242) ─────────────────────────────────────
// 학생이 시킨 되돌릴 수 없는 일을 승인 카드 없이 했으면 결과 카드에 이 목록을 코드로 붙인다. 모델이 쓴 보고문과 별개다.
// 사이트·시각·값은 실행 기록에서, 대상 이름은 페이지 글이라 제어 문자를 지우고 줄인다(규칙 6: 모델 문장에 맡기지 않는다)

export type OrderDoneWhat = 'submit' | 'send' | 'apply' | 'upload' | 'settings';

export interface OrderDoneLine {
  what: OrderDoneWhat;
  /** 실행한 페이지의 호스트 */
  site: string | null;
  /** 누른 대상 이름(페이지 글). 없으면 null */
  target: string | null;
  /** 넣은 글자 값(출처를 확인한 값만, 비밀 칸 없음) */
  values: { label: string; value: string }[];
  at: Date;
  ok: boolean;
}

const ORDER_WHAT_SAY: Record<OrderDoneWhat, string> = {
  submit: '과제 제출',
  send: '보내기',
  apply: '신청',
  upload: '파일 올리기',
  settings: '설정 변경',
};
const ORDER_SHOWN = 30;
const ORDER_VALUES_SHOWN = 3;

function orderShown(text: string): string {
  const plain = text
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > ORDER_SHOWN ? `${plain.slice(0, ORDER_SHOWN)}…` : plain;
}

function orderAt(at: Date): string {
  const s = new Date(at.getTime() + 9 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${s.getUTCMonth() + 1}/${s.getUTCDate()} ${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** 한 일 한 줄: '과제 제출 · learning.hanyang.ac.kr · "제출" · 넣은 값: 제목 3주차 보고서 · 11/20 14:03' */
export function orderDoneLine(line: OrderDoneLine): string {
  const values = line.values
    .slice(0, ORDER_VALUES_SHOWN)
    .map((v) => `${orderShown(v.label)} ${orderShown(v.value)}`.trim());
  const more = line.values.length - values.length;
  const parts = [
    ORDER_WHAT_SAY[line.what] ?? '되돌릴 수 없는 일',
    ...(line.site ? [line.site] : []),
    ...(line.target && orderShown(line.target) ? [`"${orderShown(line.target)}"`] : []),
    ...(values.length > 0
      ? [`넣은 값: ${values.join(', ')}${more > 0 ? ` 외 ${more}개` : ''}`]
      : []),
    orderAt(line.at),
  ];
  return `${parts.join(' · ')}${line.ok ? '' : ' · 끝나지 않음'}`;
}

/** 결과 카드에 붙이는 목록. 비었으면 빈 글. 끝나지 않은 줄은 그 사실을 그대로 적는다 */
export function orderDoneText(lines: readonly OrderDoneLine[]): string {
  if (lines.length === 0) return '';
  return ['시키신 대로 승인 카드 없이 한 일:', ...lines.map((l) => `- ${orderDoneLine(l)}`)].join(
    '\n',
  );
}

// 제안 수락(결정 10 제안 수락, D-244). Labre가 먼저 해 주겠다고 묻는 말은 모델 글이 아니라 제안 필드(행동 종류·항목)에서 이 템플릿이 만든다:
// 학생이 본 문장과 수락으로 열리는 범위가 같아야 한다. 항목은 자리({{item:번호}})로 두고 자리 엔진이 LMS 제목으로 채운다.

const OFFER_VERBS: Record<OfferKind, string> = {
  submit: '제출해',
  send: '메시지 보내',
  apply: '신청해',
  upload: '파일 올려',
  settings: '설정 바꿔',
  withdraw: '수강 철회해',
  pay: '결제해',
  delete: '삭제해',
  look: '직접 들어가 확인해',
};

/** 제안 문장(자리 문장). 항목이 없으면 학교 사이트에서 하는 일로 묻는다 */
export function offerSentence(kind: OfferKind, itemRef: string | null): string {
  const verb = OFFER_VERBS[kind];
  return itemRef ? `{{item:${itemRef}}} ${verb} 드릴까요?` : `학교 사이트에서 ${verb} 드릴까요?`;
}
