// 기억 도구(D-57)가 대화방에 올리는 템플릿. 약속하지 않고, 비밀 값·민감 내용을 되풀이하지 않는다.
import type { MemoryCard } from '../schema/memory';

/** 민감정보(개인정보 보호법 23조) 기억 부탁에 하는 한 문장. 저장하지 않는다(Q-27) */
export const SENSITIVE_MEMORY_REPLY = '건강 같은 민감한 내용은 따로 기억하지 않아요.';
/** 비밀번호·인증번호·카드번호 같은 값이 든 기억 부탁. 값을 되풀이하지 않는다 */
export const SECRET_MEMORY_REPLY = '그런 정보는 기억하지 않아요.';
/** 승인·제출·결제·삭제 같은 허락을 기억으로 두려는 부탁. 행동 등급은 기억으로 바뀌지 않는다 */
export const PERMISSION_MEMORY_REPLY =
  '제출이나 결제 같은 일은 기억해 두지 않고 그때마다 여쭤봐요.';

/** remember 성공 카드 행의 글과 카드 데이터 */
export function memorySavedMessage(ref: string, body: string): { body: string; card: MemoryCard } {
  return { body: `기억했어요: ${body}`, card: { type: 'memory_saved', ref, body } };
}

/** forget 카드 행의 글과 카드 데이터. 되돌리기는 앱 카드가 한다 */
export function memoryForgottenMessage(refs: string[]): { body: string; card: MemoryCard } {
  return {
    body: '말씀하신 기억은 지웠어요.',
    card: { type: 'memory_forgotten', refs, undo: true },
  };
}
