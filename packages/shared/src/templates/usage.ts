// 테스터 사용량 상한 안내(D-111). 상한에 닿은 학생의 새 메시지에 모델을 부르지 않고 워커가 올리는 한 줄이다.
// 서울 날짜 하루 상한이라 풀리는 때는 늘 밤 12시(KST 자정)다. 시각은 이 템플릿이 정하고 모델 글에 맡기지 않는다(규칙 6).

/** 그 학생의 하루 상한(금액·대화 턴)에 닿았을 때. 하루 한 번 */
export const STUDENT_CAP_REPLY = '오늘 테스트 사용량을 다 썼어요. 밤 12시에 다시 열려요.';
/** 워커 전체 하루 상한(cost-guard)에 닿았을 때. 학생마다 하루 한 번 */
export const WORKER_PAUSED_REPLY = '지금 Labre가 잠시 쉬고 있어요. 곧 다시 열게요.';

// 학교 차단 대비(D-112). 학교 사이트가 접속을 막은 신호를 본 학생에게 한 번 보내는 푸시와, 전체 브레이크를 켰을 때 운영자에게
// 보내는 푸시. 운영자 푸시는 사유 코드만 싣는다(학생·과목·주소 없음).

/** 차단 신호로 그 학생의 자동 LMS 확인을 24시간 멈췄을 때. 정지 한 번에 한 번 */
export const LMS_PAUSED_PUSH = {
  title: 'Labre',
  body: '학교 사이트가 접속을 막은 것 같아 자동 확인을 잠시 멈췄어요. 직접 LMS에서 확인해 주세요.',
  action: '',
} as const;

/** 전체 브레이크 사유 코드 */
export type LmsBrakeReason = 'http_429' | 'multi_student';

/** 전체 브레이크를 켰을 때 운영자 푸시. 본문은 로그와 같은 코드 한 줄 */
export function lmsBrakeOperatorPush(reason: LmsBrakeReason): {
  title: string;
  body: string;
  action: string;
} {
  return { title: 'Labre 운영', body: `lms.brake_on.${reason}`, action: '' };
}
