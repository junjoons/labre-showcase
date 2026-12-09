// P41 대화 안 학교 계정 연결 카드·결과 행의 고정 글.
// 학생에게 보일 다른 문장은 넣지 않는다. 모델이 대화 행 body를 읽으므로 주소·도메인은 싣지 않는다(custom 포함).
import type { SchoolLoginCardSite, SchoolLoginResult } from '../schema/school-login-card';

/** 카드 행 body 고정 글. 옛 앱에서는 이 한 줄만 보인다 */
export const SCHOOL_LOGIN_CARD_BODY: Record<SchoolLoginCardSite, string> = {
  hanyang: '한양대 계정 연결 카드',
  naver: '네이버 연결 카드',
  google: '구글 연결 카드',
  custom: '계정 연결 카드',
};

/** 결과 행 saved 고정 글(사이트별, 조사까지 표에 직접 쓴다) */
export const SCHOOL_LOGIN_SAVED_BODY: Record<SchoolLoginCardSite, string> = {
  hanyang: '한양대 계정을 연결했어요.',
  naver: '네이버를 연결했어요.',
  google: '구글을 연결했어요.',
  custom: '계정을 연결했어요.',
};

/** 결과 행 body 고정 글(한양대) */
export const SCHOOL_LOGIN_RESULT_BODY: Record<SchoolLoginResult, string> = {
  saved: SCHOOL_LOGIN_SAVED_BODY.hanyang,
  cancelled: '나중에 연결할게요.',
};

export function schoolLoginCardBody(site: SchoolLoginCardSite = 'hanyang'): string {
  return SCHOOL_LOGIN_CARD_BODY[site];
}

export function schoolLoginResultBody(
  result: SchoolLoginResult,
  site: SchoolLoginCardSite = 'hanyang',
): string {
  return result === 'saved' ? SCHOOL_LOGIN_SAVED_BODY[site] : SCHOOL_LOGIN_RESULT_BODY.cancelled;
}
