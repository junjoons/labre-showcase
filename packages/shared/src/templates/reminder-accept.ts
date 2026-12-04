// 알림 제안에 대한 학생의 짧은 수락·거절 답 판정(D-335).
// policy.ts의 수락 표를 import하지 않고 알림 제안 전용 낱말표를 따로 둔다.

export type ReminderReplyClass = 'accept' | 'decline' | 'other';

export const REMINDER_ACCEPT_WORDS = [
  '응',
  '웅',
  '엉',
  '어',
  'ㅇ',
  'ㅇㅇ',
  'ㅇㅇㅇ',
  'ㅇㅋ',
  'ㅇㅋㅇㅋ',
  '네',
  '넵',
  '넹',
  '넹넹',
  '녜',
  '예',
  '옹',
  '옹옹',
  '얍',
  '얍얍',
  'yes',
  'yep',
  'yeah',
  'ok',
  'okay',
  '오케이',
  '오키',
  '오키도키',
  '콜',
  '그래',
  '그래요',
  '그러자',
  '그렇게',
  '좋아',
  '좋아요',
  '좋지',
  '좋죠',
  '좋습니다',
  '굿',
  'good',
  '알겠어',
  '알겠어요',
  '해',
  '해요',
  '해줘',
  '해줘요',
  '해주세요',
  '해주라',
  '줘',
  '줘요',
  '주세요',
  '맞춰줘',
  '맞춰줘요',
  '잡아줘',
  '잡아줘요',
  '부탁',
  '부탁해',
  '부탁해요',
  '부탁드려요',
  '부탁드립니다',
  '부탁합니다',
  'ㄱㄱ',
  '고고',
  '가자',
  '진행',
  '진행해',
  '고마워',
  '고마워요',
  '감사해요',
  '감사합니다',
  '땡큐',
  '바로',
  '지금',
  '얼른',
  '빨리',
  '꼭',
  '좀',
  '👍',
  '👌',
  '🙆',
] as const;

export const REMINDER_DECLINE_WORDS = [
  '아니',
  '아니요',
  '아뇨',
  '아냐',
  '됐어',
  '됐어요',
  '괜찮아',
  '괜찮아요',
  '필요없어',
  '필요없어요',
  'ㄴㄴ',
  '노',
  'no',
  '싫어',
  '싫어요',
  '안해',
  '안할래',
  '하지마',
  '하지마요',
  '그만',
] as const;

const DECORATION_RE = /[\s!~.,^ㅎㅋ♡♥❤😊🙂😀😁🥰☺♪…‼\uFE0F]+/gu;

function isConcatenationOf(text: string, words: readonly string[]): boolean {
  const n = text.length;
  if (n === 0) return false;
  const dp = new Array<boolean>(n + 1).fill(false);
  dp[0] = true;
  for (let i = 0; i < n; i++) {
    if (!dp[i]) continue;
    for (const word of words) {
      if (i + word.length <= n && text.startsWith(word, i)) {
        dp[i + word.length] = true;
      }
    }
  }
  return dp[n] === true;
}

/**
 * 알림 제안에 대한 학생의 답을 'accept' | 'decline' | 'other'로 판정한다.
 * '?'나 '？'가 있으면 무조건 'other'다.
 */
export function classifyReminderReply(text: string): ReminderReplyClass {
  if (text.includes('?') || text.includes('？')) return 'other';
  const normalized = text.toLowerCase().replace(DECORATION_RE, '');
  if (!normalized) return 'other';
  if (isConcatenationOf(normalized, REMINDER_ACCEPT_WORDS)) return 'accept';
  if (isConcatenationOf(normalized, REMINDER_DECLINE_WORDS)) return 'decline';
  return 'other';
}
