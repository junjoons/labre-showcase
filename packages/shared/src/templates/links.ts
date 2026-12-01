// 카드와 사실 자리({{link}})가 같이 쓰는 LMS 링크(D-196, 옛 slots.ts lmsLink). 저장된 주소를 믿지 않고 과목·종류·항목 정수 id만 읽어
// LMS_ORIGIN 아래에 다시 만든다. 모양이 다르면 링크를 걸지 않는다(제목만).

export const LMS_ORIGIN = 'https://learning.hanyang.ac.kr';
/**
 * 한양대 포털. 실행 에이전트 지시문이 LMS_ORIGIN과 함께 학교 사이트 주소로 싣는다(D-264). 학교 도메인이라 이동 제한(D-109)의
 * 신뢰 호스트 안이다
 */
export const HY_PORTAL_ORIGIN = 'https://portal.hanyang.ac.kr';

const LMS_PATH =
  /^https:\/\/learning\.hanyang\.ac\.kr\/courses\/([0-9]{1,12})\/(assignments|discussion_topics|modules\/items)\/([0-9]{1,12})$/;

/** 저장된 주소에서 정수 id만 읽어 LMS_ORIGIN 아래에 다시 만든다. 모양이 다르면 null(링크 없음) */
export function lmsLink(url: string | null | undefined): string | null {
  const m = url ? LMS_PATH.exec(url) : null;
  if (!m) return null;
  return `${LMS_ORIGIN}/courses/${Number(m[1])}/${m[2]}/${Number(m[3])}`;
}
