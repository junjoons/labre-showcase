// D-541 발걸음 이름표 키 → 학생용 글·아이콘 이름 표(순수, 화면 없음).
// 키 목록의 원본: packages/shared/src/schema/work-step.ts 의 STEP_LABELS(TOOL_STEP_LABEL 값 포함).
// 앱은 서버 코드를 import하지 않고 같은 키를 아래 배열로 두며, stepLabels.test.ts가 문자열 배열로 고정한다.
// 서버 목록이 바뀌면 그 시험이 먼저 깨진다.

export type StepIconName =
  | 'lock'
  | 'megaphone'
  | 'list-checks'
  | 'refresh'
  | 'folder'
  | 'file-text'
  | 'mic'
  | 'book-open'
  | 'globe'
  | 'calendar-plus'
  | 'bell'
  | 'hourglass'
  | 'arrow-down-to-line'
  | 'circle-pause'
  | 'shield'
  | 'circle-x'
  | 'circle-check'
  | 'chevron-down';

export interface StepLabelText {
  text: string;
  icon: StepIconName;
  tone: 'tool' | 'state';
}

export const STEP_LABEL_KEYS = [
  'check_deadlines',
  'check_attendance',
  'search_lms',
  'open_lms',
  'read_lms',
  'search_lecture',
  'open_lecture',
  'search_web',
  'read_web',
  'update_item',
  'add_deadline',
  'record_fact',
  'start_task',
  'check_task',
  'update_prefs',
  'create_proposal',
  'request_feature',
  'update_alerts',
  'set_follow_up',
  'remember_affiliation',
  'choose_account',
  'request_login',
  'save_memory',
  'forget_memory',
  'list_memories',
  'schedule_routine',
  'list_routines',
  'update_routine',
  'cancel_routine',
  'accept_offer',
  'arrival.lms_read',
  'arrival.task_result',
  'arrival.lms_new',
  'arrival.follow_up',
  'arrival.wake',
  'arrival.deadlines',
  'arrival.attendance',
  'arrival.lecture',
  'arrival.handoff',
  'arrival.checkin',
  'arrival.report',
  'arrival.task_delayed',
  'wait.background_read',
  'wait.task',
  'wait.approval',
  'wait.human',
  'wait.student',
  'wait.follow_up',
  'wait.login',
  'blocked.login_required',
  'blocked.account_pick',
  'blocked.lms_unavailable',
  'blocked.lms_rate_limit',
  'blocked.permission',
  'blocked.consent_missing',
  'blocked.budget',
  'blocked.demo_mode',
  'blocked.untrusted_args',
  'blocked.not_readable',
  'blocked.login_cooldown',
  'blocked.second_factor',
  'blocked.captcha',
  'blocked.student_step',
  'blocked.handoff_timeout',
  'blocked.bad_password',
  'blocked.no_login_saved',
  'blocked.approval_wait',
  'done.answered',
  'done.completed',
  'done.not_found',
  'done.handed_off',
  'done.silent',
  'done.cancelled',
  'done.failed',
  'other',
] as const;

export type StepLabelKey = (typeof STEP_LABEL_KEYS)[number];

const tool = (text: string, icon: StepIconName): StepLabelText => ({ text, icon, tone: 'tool' });
const state = (text: string, icon: StepIconName): StepLabelText => ({ text, icon, tone: 'state' });

const ARRIVAL = state('결과 도착', 'arrow-down-to-line');
const WAITING = state('기다리는 중', 'hourglass');
const BLOCKED = state('기다리는 중', 'circle-pause');
const BLOCKED_APPROVAL = state('기다리는 중', 'shield');

export const STEP_LABEL_TEXT: Readonly<Record<StepLabelKey, StepLabelText>> = {
  check_deadlines: tool('과제 목록 확인', 'list-checks'),
  check_attendance: tool('출석 확인', 'list-checks'),
  search_lms: tool('받아 둔 자료에서 찾기', 'book-open'),
  open_lms: tool('강의자료 열기', 'file-text'),
  read_lms: tool('학교 정보 읽기', 'refresh'),
  search_lecture: tool('수업 녹음에서 찾기', 'mic'),
  open_lecture: tool('수업 녹음 열기', 'mic'),
  search_web: tool('웹에서 찾기', 'globe'),
  read_web: tool('웹 페이지 읽기', 'globe'),
  update_item: tool('항목 수정', 'file-text'),
  add_deadline: tool('일정 등록', 'calendar-plus'),
  record_fact: tool('기억해 두기', 'file-text'),
  start_task: tool('작업 시작', 'refresh'),
  check_task: tool('작업 상태 확인', 'list-checks'),
  update_prefs: tool('설정 변경', 'list-checks'),
  create_proposal: tool('제안 만들기', 'file-text'),
  request_feature: tool('기능 요청', 'megaphone'),
  update_alerts: tool('알림 설정 변경', 'bell'),
  set_follow_up: tool('알림 만들기', 'bell'),
  remember_affiliation: tool('학교 정보 저장', 'folder'),
  choose_account: tool('계정 고르기', 'lock'),
  request_login: tool('학교 로그인', 'lock'),
  save_memory: tool('기억 저장', 'file-text'),
  forget_memory: tool('기억 지우기', 'circle-x'),
  list_memories: tool('기억 목록 확인', 'list-checks'),
  schedule_routine: tool('루틴 예약', 'calendar-plus'),
  list_routines: tool('루틴 목록 확인', 'list-checks'),
  update_routine: tool('루틴 수정', 'calendar-plus'),
  cancel_routine: tool('루틴 취소', 'circle-x'),
  accept_offer: tool('제안 수락', 'circle-check'),
  'arrival.lms_read': ARRIVAL,
  'arrival.task_result': ARRIVAL,
  'arrival.lms_new': ARRIVAL,
  'arrival.follow_up': ARRIVAL,
  'arrival.wake': ARRIVAL,
  'arrival.deadlines': ARRIVAL,
  'arrival.attendance': ARRIVAL,
  'arrival.lecture': ARRIVAL,
  'arrival.handoff': ARRIVAL,
  'arrival.checkin': ARRIVAL,
  'arrival.report': ARRIVAL,
  'arrival.task_delayed': ARRIVAL,
  'wait.background_read': WAITING,
  'wait.task': WAITING,
  'wait.approval': WAITING,
  'wait.human': WAITING,
  'wait.student': WAITING,
  'wait.follow_up': WAITING,
  'wait.login': WAITING,
  'blocked.login_required': BLOCKED,
  'blocked.account_pick': BLOCKED,
  'blocked.lms_unavailable': BLOCKED,
  'blocked.lms_rate_limit': BLOCKED,
  'blocked.permission': BLOCKED,
  'blocked.consent_missing': BLOCKED,
  'blocked.budget': BLOCKED,
  'blocked.demo_mode': BLOCKED,
  'blocked.untrusted_args': BLOCKED,
  'blocked.not_readable': BLOCKED,
  'blocked.login_cooldown': BLOCKED,
  'blocked.second_factor': BLOCKED,
  'blocked.captcha': BLOCKED,
  'blocked.student_step': BLOCKED,
  'blocked.handoff_timeout': BLOCKED,
  'blocked.bad_password': BLOCKED,
  'blocked.no_login_saved': BLOCKED,
  'blocked.approval_wait': BLOCKED_APPROVAL,
  'done.answered': state('답변 완료', 'circle-check'),
  'done.completed': state('작업 완료', 'circle-check'),
  'done.not_found': state('찾지 못함', 'circle-x'),
  'done.handed_off': state('직접 넘김', 'circle-pause'),
  'done.silent': state('조용히 끝남', 'circle-check'),
  'done.cancelled': state('취소됨', 'circle-x'),
  'done.failed': state('하지 못함', 'circle-x'),
  other: tool('다른 작업', 'list-checks'),
};

/** 모르는 키·빈 키·other의 글. 줄 종류는 tool. */
export const STEP_LABEL_FALLBACK: StepLabelText = tool('다른 작업', 'list-checks');

/** 기다림이 끝난 뒤의 상태 줄 고정 글. */
export const STEP_WAIT_ENDED: StepLabelText = state('기다림', 'hourglass');

const KEY_SET: ReadonlySet<string> = new Set(STEP_LABEL_KEYS);

/** 이름표 키 → 글·아이콘. 표에 없는 값은 입력과 상관없이 '다른 작업'. */
export function stepLabelText(label: string | null | undefined): StepLabelText {
  return typeof label === 'string' && KEY_SET.has(label)
    ? STEP_LABEL_TEXT[label as StepLabelKey]
    : STEP_LABEL_FALLBACK;
}

/** 막힘 줄 아이콘: 승인 기다림은 shield, 그 밖은 circle-pause. */
export function blockedIcon(blockedState: string | null | undefined): StepIconName {
  return blockedState === 'waiting_approval' ? 'shield' : 'circle-pause';
}
