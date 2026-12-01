/**
 * 학교 로그인용 금고 항목의 주소(D-263). 워커는 금고 항목의 origins에 이 값이 있고 정책이 auto일 때만
 * 학교 사이트에 로그인한다(services/worker/src/runner/skill-task.ts HY_LOGIN_ORIGIN).
 * 워커 쪽 값과 같은지는 apps/app의 schoolAccount.test가 워커 소스와 대조한다.
 */
export const HY_LOGIN_ORIGIN = 'https://api.hanyang.ac.kr';

/** 학교 도메인. 이 아래 호스트로 넣은 금고 항목은 학교 계정으로 본다(점 경계). */
export const HY_SCHOOL_DOMAIN = 'hanyang.ac.kr';
