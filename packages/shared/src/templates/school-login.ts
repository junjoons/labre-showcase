// P41 대화 안 학교 계정 연결 카드·결과 행의 고정 글.
// 학생에게 보일 다른 문장은 넣지 않는다.
import type { SchoolLoginResult, SchoolLoginSite } from '../schema/school-login-card';

/** 카드 행 body 고정 글. 옛 앱에서는 이 한 줄만 보인다 */
export const SCHOOL_LOGIN_CARD_BODY: Record<SchoolLoginSite, string> = {
  hanyang: '한양대 계정 연결 카드',
};

/** 결과 행 body 고정 글 */
export const SCHOOL_LOGIN_RESULT_BODY: Record<SchoolLoginResult, string> = {
  saved: '한양대 계정을 연결했어요.',
  cancelled: '나중에 연결할게요.',
};

export function schoolLoginCardBody(site: SchoolLoginSite = 'hanyang'): string {
  return SCHOOL_LOGIN_CARD_BODY[site];
}

export function schoolLoginResultBody(result: SchoolLoginResult): string {
  return SCHOOL_LOGIN_RESULT_BODY[result];
}
