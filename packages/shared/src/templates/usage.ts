// 테스터 사용량 상한 안내(D-111). 상한에 닿은 학생의 새 메시지에 모델을 부르지 않고 워커가 올리는 한 줄이다.
// 서울 날짜 하루 상한이라 풀리는 때는 늘 밤 12시(KST 자정)다. 시각은 이 템플릿이 정하고 모델 글에 맡기지 않는다(규칙 6).

/** 그 학생의 하루 상한(금액·대화 턴)에 닿았을 때. 하루 한 번 */
export const STUDENT_CAP_REPLY = '오늘 테스트 사용량을 다 썼어요. 밤 12시에 다시 열려요.';
/** 워커 전체 하루 상한(cost-guard)에 닿았을 때. 학생마다 하루 한 번 */
export const WORKER_PAUSED_REPLY = '지금 Labre가 잠시 쉬고 있어요. 곧 다시 열게요.';

// 팀원 주간 한도(D-593). 월요일 0시(서울)에 다시 열리고, 체험 기간 끝은 템플릿이 정한다(규칙 6).
/** 주간 합산 한도에 닿았고 다시 열리는 월요일이 체험 끝 시각 앞일 때. 주 한 번 */
export const STUDENT_WEEKLY_CAP_REPLY = '이번 주 사용량을 다 썼어요. 월요일 0시에 다시 열려요.';
/** 주간 합산 한도에 닿았는데 다시 열릴 월요일이 체험 끝 시각 뒤일 때. 주 한 번 */
export const STUDENT_WEEKLY_CAP_FINAL_REPLY =
  '이번 주 사용량을 다 썼어요. 체험 기간이 곧 끝나서 더 열리지 않아요.';
/** 체험 기간이 끝난 뒤 첫 메시지. 모델을 부르지 않고 주 한 번 */
export const TESTER_PERIOD_ENDED_REPLY = '체험 기간이 끝났어요. 함께 써 주셔서 고마워요.';

// 학교 차단 대비(D-112). 학교 사이트가 접속을 막은 신호를 본 학생에게 한 번 보내는 푸시와, 전체 브레이크를 켰을 때 운영자에게
// 보내는 푸시. 운영자 디버깅 푸시는 '[DEBUG] '로 시작하는 쉬운 한국어 문장 끝에 로그 코드를 괄호로 둔다(학생·과목·주소 없음, D-650).

/** 차단 신호로 그 학생의 자동 LMS 확인을 24시간 멈췄을 때. 정지 한 번에 한 번 */
export const LMS_PAUSED_PUSH = {
  title: 'Labre',
  body: '학교 사이트가 접속을 막은 것 같아 자동 확인을 잠시 멈췄어요. 직접 LMS에서 확인해 주세요.',
  action: '',
} as const;

/** 운영자(주인) 디버깅 푸시 본문 앞머리(D-650) */
export const DEBUG_PREFIX = '[DEBUG] ';

const OPERATOR_TITLE = 'Labre 운영';

const safeUserHead = (user: string): string =>
  user.replace(/[^A-Za-z0-9_]/g, '').slice(0, 4) || 'none';

/** 전체 브레이크 사유 코드 */
export type LmsBrakeReason = 'http_429' | 'multi_student';

const LMS_BRAKE_MESSAGE: Record<LmsBrakeReason, string> = {
  http_429:
    '학교 사이트가 요청이 너무 많다는 신호(429)를 보내서 모든 학생의 LMS 자동 확인을 멈췄어요',
  multi_student: '여러 학생 계정에서 학교 차단 신호가 겹쳐서 모든 학생의 LMS 자동 확인을 멈췄어요',
};

/** 전체 브레이크를 켰을 때 운영자 푸시(D-650) */
export function lmsBrakeOperatorPush(reason: LmsBrakeReason): {
  title: string;
  body: string;
  action: string;
} {
  return {
    title: OPERATOR_TITLE,
    body: `${DEBUG_PREFIX}${LMS_BRAKE_MESSAGE[reason]} · 운영자가 풀어야 다시 열려요 (lms.brake_on.${reason})`,
    action: '',
  };
}

/** 화면 글자 차단 판정 `<detector>.<key>` → 고정 낱말 표(화면에서 읽은 글자가 아니다, D-650) */
const LMS_PAGE_CHECK_TERMS: Record<string, string> = {
  'challenge.just_a_moment': 'Just a moment',
  'challenge.checking_browser': 'Checking your browser',
  'challenge.attention_required': 'Attention required',
  'challenge.verify_human': 'Verify you are human',
  'challenge.are_you_robot': 'Are you a robot',
  'challenge.access_denied': 'Access denied',
  'challenge.ko_human_check': '사람인지 확인',
  'challenge.ko_abnormal_access': '비정상적인 접근',
  'challenge.ko_access_blocked': '접근이 차단',
  'challenge.ko_conn_blocked': '접속이 차단',
  'challenge.ko_conn_limited': '접속이 제한',
  'challenge.ko_access_limited': '접근이 제한',
  'challenge.ko_automated': '자동화된 접근',
  '[학교 시스템 연동 세부 가림]': '[학교 시스템 연동 세부 가림]',
  '[학교 시스템 연동 세부 가림]': '[학교 시스템 연동 세부 가림]',
  '[학교 시스템 연동 세부 가림]': '접근 제한',
  '[학교 시스템 연동 세부 가림]': '접속 제한',
  '[학교 시스템 연동 세부 가림]': '비정상 접속',
};

function pageCheckReasonText(code: string): string {
  if (code === '[학교 시스템 연동 세부 가림]') return '로그인 판정이 [학교 시스템 연동 세부 가림]으로 본 화면';
  const parts = code.split('.');
  if (parts.length !== 3) return '사유 코드는 괄호 안을 보세요';
  const [detector, key, where] = parts;
  const termKey = `${detector}.${key}`;
  if (!Object.hasOwn(LMS_PAGE_CHECK_TERMS, termKey)) return '사유 코드는 괄호 안을 보세요';
  const term = LMS_PAGE_CHECK_TERMS[termKey]!;
  if (where === 'title') return `화면 제목의 '${term}' 글자`;
  if (where === 'body') return `화면 본문의 '${term}' 글자`;
  return '사유 코드는 괄호 안을 보세요';
}

/**
 * 화면 글자만으로 학교 차단이라 본 회차의 운영자 푸시(D-644, D-650). 정지·브레이크는 걸지 않았다. code는 로그의
 * `<detector>.<key>.<where>` 꼬리, user는 학생 id 앞 4자리다. 화면 글·과목·주소는 넣지 않는다
 */
export function lmsPageCheckOperatorPush(
  code: string,
  user: string,
): { title: string; body: string; action: string } {
  const trimmed = code.trim();
  const safeCode = /[A-Za-z0-9]/.test(trimmed) ? trimmed.replace(/[^A-Za-z0-9_.]/g, '_') : 'none';
  const safeUser = safeUserHead(user);
  const reason = pageCheckReasonText(trimmed);
  return {
    title: OPERATOR_TITLE,
    body: `${DEBUG_PREFIX}학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 ${safeUser} · ${reason} (lms.page_check.${safeCode})`,
    action: '',
  };
}

/** 한양대 로그인 멈춤 정리된 상태 코드 → 화면 이름(D-650) */
const LOGIN_STUCK_SCREEN: Record<string, string> = {
  login: '다시 나온 로그인 화면',
  lms_home: 'LMS 첫 화면처럼 보이는 화면',
  [학교 시스템 연동 세부 가림]: '[학교 시스템 연동 세부 가림]',
  captcha: '사람 확인 화면',
  password_error: '비밀번호 오류로 보이는 화면',
  second_factor: '추가 인증 화면',
  affiliation_select: '소속 선택 화면',
};

/**
 * 한양대 로그인 중 알 수 없는 화면에서 멈췄을 때 운영자 푸시(D-647, D-650).
 * code는 소문자 [a-z0-9_] 코드, user는 학생 id 허용 글자 앞 4자리만 남기고 화면 글·제목·주소는 넣지 않는다
 */
export function loginStuckOperatorPush(
  code: string,
  user: string,
): { title: string; body: string; action: string } {
  const trimmed = code.trim().toLowerCase();
  const safeCode = /[a-z0-9]/.test(trimmed) ? trimmed.replace(/[^a-z0-9_]/g, '_') : 'none';
  const safeUser = safeUserHead(user);
  const screen = Object.hasOwn(LOGIN_STUCK_SCREEN, safeCode)
    ? LOGIN_STUCK_SCREEN[safeCode]!
    : '알 수 없는 화면';
  return {
    title: OPERATOR_TITLE,
    body: `${DEBUG_PREFIX}한양대 로그인 뒤 ${screen}에서 멈췄어요 · 계정 ${safeUser} · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.${safeCode})`,
    action: '',
  };
}
