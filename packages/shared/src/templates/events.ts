// 이벤트 턴에 코드 규칙이 말할 때 쓰는 고정 문구(D-50). 해요체 짧은 한 문장씩, 날짜·숫자·과목명·내부 용어 없음.
// 모델 말풍선과 같은 검사기를 지나도 그대로 남는 문장만 둔다(시험이 확인한다).

/** 작업 실패 사유. 사유 코드만 받고 예외 메시지·페이지 내용은 받지 않는다 */
export type FailReason = 'site_down' | 'unknown';

/** 실패: 무엇이 안 됐는지 한 줄 + 다음에 할 일 한 줄. 연달아 실패면 같은 말을 되풀이하지 않는다 */
export function taskFailedLines(reason: FailReason, repeated = false): string[] {
  if (reason === 'site_down') {
    return repeated
      ? ['이번에도 학교 사이트가 안 열려요', '조금 뒤에 한 번 더 볼게요']
      : ['학교 사이트가 지금 안 열려요', '조금 있다가 다시 볼게요'];
  }
  return repeated
    ? ['이번에도 끝까지 못 했어요', '조금 뒤에 해 보는 게 좋겠어요']
    : ['이번엔 끝까지 못 했어요', '한 번 더 해 볼까요?'];
}

/** 동기화 알림(아침 묶음 마감, 관심 분야 새 공지). 화면의 알림을 가리키는 짧은 말 */
export function syncNoticeLines(topic: 'deadlines' | 'notices', interest?: string): string[] {
  if (topic === 'deadlines') return ['챙길 마감이 있어서 보내요', '위에서 한 번 봐 주세요'];
  return [interest ? `${interest} 공지가 새로 올라왔어요` : '새 공지가 올라왔어요'];
}

/** 넘겨받기 안내가 아직 화면에 없을 때 올리는 템플릿 카드 */
export function handoffText(reason: 'login_required' | 'human_step'): string {
  return reason === 'login_required'
    ? '학교 로그인이 풀렸어요. 아래 보안 로그인으로 들어와 주세요'
    : '화면에서 한 번만 확인해 주세요';
}

/** 먼저 안부를 건넬 차례인데 모델이 침묵했을 때 */
export const CHECKIN_FALLBACK = ['요즘 좀 어때요?'];
