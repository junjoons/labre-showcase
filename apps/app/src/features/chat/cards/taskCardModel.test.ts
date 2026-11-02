import { describe, expect, it } from 'vitest';
import { approvalReply } from './taskCardModel';

describe('approvalReply', () => {
  it('승인은 고른 허용 범위를 말한다', () => {
    expect(approvalReply('task')).toBe('이번 작업 범위로 승인했어요. 이어서 진행할게요.');
  });

  it('취소는 제출하지 않았다고 말한다', () => {
    expect(approvalReply(null)).toBe('취소했어요. 제출하지 않았어요.');
  });
});
import { AI_USE_CHECKS, SCOPES, canApprove, formatRemaining } from './taskCardModel';

describe('canApprove', () => {
  const none = { allowed: false, disclosed: false };

  it('AI가 쓴 과제가 아니면 확인 없이 열린다', () => {
    expect(canApprove(false, none)).toBe(true);
  });

  it('AI가 쓴 과제는 허용과 표기를 둘 다 확인해야 열린다', () => {
    expect(canApprove(true, none)).toBe(false);
    expect(canApprove(true, { allowed: true, disclosed: false })).toBe(false);
    expect(canApprove(true, { allowed: false, disclosed: true })).toBe(false);
    expect(canApprove(true, { allowed: true, disclosed: true })).toBe(true);
  });

  it('확인 항목은 허용과 표기 둘이다', () => {
    expect(AI_USE_CHECKS.map((c) => c.key)).toEqual(['allowed', 'disclosed']);
  });
});

describe('formatRemaining', () => {
  it('분:초로 표시한다', () => {
    expect(formatRemaining(180)).toBe('3:00');
    expect(formatRemaining(75)).toBe('1:15');
    expect(formatRemaining(9.9)).toBe('0:09');
  });
  it('0 미만은 0:00', () => {
    expect(formatRemaining(-5)).toBe('0:00');
  });
});

describe('SCOPES', () => {
  it('1회, 작업, 기간, 항상 순서', () => {
    expect(SCOPES.map((s) => s.value)).toEqual(['once', 'task', 'period', 'always']);
  });
});
