// 이벤트 턴에 코드 규칙이 말할 때 쓰는 고정 문구(D-50). 해요체 짧은 한 문장씩, 날짜·숫자·과목명·내부 용어 없음.
// 모델 말풍선과 같은 검사기를 지나도 그대로 남는 문장만 둔다(시험이 확인한다).

/** 작업 실패 사유. 사유 코드만 받고 예외 메시지·페이지 내용은 받지 않는다 */
export type FailReason = 'site_down' | 'unknown';

/** 실패: 무엇이 안 됐는지 한 줄 + 다음에 할 일 한 줄. 연달아 실패면 같은 말을 되풀이하지 않는다 */
export function taskFailedLines(reason: FailReason, repeated = false): string[] {
  if (reason === 'site_down') {
    return repeated
      ? ['이번에도 학교 사이트가 안 열려요.', '조금 뒤에 한 번 더 볼게요.']
      : ['학교 사이트가 지금 안 열려요.', '조금 있다가 다시 볼게요.'];
  }
  return repeated
    ? ['이번에도 끝까지 못 했어요.', '조금 뒤에 해 보는 게 좋겠어요.']
    : ['이번엔 끝까지 못 했어요.', '한 번 더 해 볼까요?'];
}

/** 동기화 알림(아침 묶음 마감, 관심 분야 새 공지). 화면의 알림을 가리키는 짧은 말 */
export function syncNoticeLines(topic: 'deadlines' | 'notices', interest?: string): string[] {
  if (topic === 'deadlines') return ['챙길 마감이 있어서 보내요.', '위에서 한 번 봐 주세요.'];
  return [interest ? `${interest} 공지가 새로 올라왔어요.` : '새 공지가 올라왔어요.'];
}

/** 넘겨받기 안내가 아직 화면에 없을 때 올리는 템플릿 카드 */
export function handoffText(reason: 'login_required' | 'human_step'): string {
  return reason === 'login_required'
    ? '학교 로그인이 풀렸어요. 아래 보안 로그인으로 들어와 주세요.'
    : '화면에서 한 번만 확인해 주세요.';
}

/** 먼저 안부를 건넬 차례인데 모델이 침묵했을 때 */
export const CHECKIN_FALLBACK = ['요즘 좀 어때요?'];

/**
 * 맡긴 일 결과 사건 턴(D-148, D-638): 말해야 하는 완료인데 모델이 두 번 다 말하지 않았을 때 한 줄. 결과 행은 학생 화면에 안 보이니
 * 화면의 무엇도 가리키지 않는 독립 문장이다. 끊김 줄(TURN_STUCK_*)과 다른 줄이다
 */
export const RESULT_SILENT_OPEN_LINE = '일은 마쳤어요. 궁금한 걸 말씀해 주시면 바로 알려 드릴게요.';
/** 같은 경우의 실패 결과(D-148, D-638). 결과 행 본문이 없거나 비었을 때만 쓰는 독립 문장 */
export const RESULT_FAILED_OPEN_LINE =
  '맡기신 일을 끝내지 못했어요. 어디서 막혔는지 물어봐 주시면 말씀드릴게요.';
/**
 * 뒤에서 이어 받은 그 자리 LMS 읽기(D-154)가 끝났는데 답 못 받은 물음이 있고 모델이 말하지 않았을 때. 화면에 카드가 없어 결과를 가리키지 않는다
 */
export const LMS_READ_DONE_LINE = '읽어 온 내용으로 답을 정리하지 못했어요. 죄송해요.';
/** 같은 경우의 실패·상한(D-154) */
export const LMS_READ_FAILED_LINE = 'LMS에서 끝까지 읽어 오지 못했어요. 죄송해요.';

// ── 부탁에 묶인 뒤 이어 찾기(D-165) ───────────────────────────────────────────
/** 다시 보기·확인 회차에서 찾던 글이 나왔는데 모델이 두 번 다 말하지 않았을 때 */
export const WAKE_FOUND_LINE = '찾으시던 글이 새로 올라왔어요.';
/** 맡긴 일이 30분 넘게 결과가 없는데 모델이 말하지 않았을 때(부탁은 그대로 기다린다) */
export const WAKE_OVERDUE_LINES = [
  '맡긴 일이 생각보다 오래 걸려서 아직 결과가 없어요.',
  '결과가 오면 바로 이어서 말씀드릴게요.',
];
/** 약속이 남은 부탁을 48시간 뒤 접을 때 모델이 말하지 않았을 때(못 했을 때의 말: 사과, 가능성, 다음 수) */
export const WAKE_FOLD_LINES = [
  '죄송해요, 부탁하신 건 끝내 찾지 못했어요.',
  '아직 올라오지 않았을 수 있어요. 말씀해 주시면 다시 찾아볼게요.',
];
