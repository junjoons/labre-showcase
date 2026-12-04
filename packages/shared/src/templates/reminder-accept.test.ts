import { describe, expect, it } from 'vitest';
import {
  REMINDER_ACCEPT_WORDS,
  REMINDER_DECLINE_WORDS,
  classifyReminderReply,
} from './reminder-accept';

describe('classifyReminderReply(D-335)', () => {
  it('수락 낱말과 그 이어 붙임·장식은 accept로 판정한다', () => {
    const cases = [
      '얍',
      '얍!',
      '얍얍',
      '응응',
      'ㅇㅇ ㄱㄱ',
      '넵 좋아요 😊',
      '👍',
      '오키도키~',
      '그렇게 해줘',
      'OK!',
      'YES!!',
      'ㅇㅋ',
      'ㅇㅋㅇㅋ',
      '응ㅎㅎ',
      '좋아요❤️',
      '얍‼',
      '오케이…',
      '바로 부탁드립니다♪',
    ];
    for (const input of cases) {
      expect(classifyReminderReply(input), input).toBe('accept');
    }
  });

  it('거절 낱말과 그 이어 붙임·장식은 decline으로 판정한다', () => {
    const cases = [
      '됐어',
      '아니요',
      'ㄴㄴ',
      '괜찮아요!',
      'NO~',
      '아니 됐어요',
      '필요없어요ㅎㅎ',
      '싫어 그만',
    ];
    for (const input of cases) {
      expect(classifyReminderReply(input), input).toBe('decline');
    }
  });

  it('되물음·조건·섞임·빈 글·장식만 있는 글은 other로 판정한다', () => {
    const cases = [
      '응 근데 내일로 해줘',
      '응?',
      '응？',
      '점심쯤으로 해줘',
      '그래 주면 고맙지',
      '응 아니',
      '아니 응',
      '알림 필요해?',
      '12시',
      '',
      '   ',
      '!!!',
      'ㅋㅋㅎ',
      '😊',
    ];
    for (const input of cases) {
      expect(classifyReminderReply(input), input).toBe('other');
    }
  });

  it('수락·거절 낱말표의 모든 항목을 단독으로 정확히 판정한다', () => {
    for (const word of REMINDER_ACCEPT_WORDS) {
      expect(classifyReminderReply(word), word).toBe('accept');
    }
    for (const word of REMINDER_DECLINE_WORDS) {
      expect(classifyReminderReply(word), word).toBe('decline');
    }
  });
});
