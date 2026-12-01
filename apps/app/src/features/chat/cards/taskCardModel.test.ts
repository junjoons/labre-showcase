import { describe, expect, it } from 'vitest';
import {
  AI_USE_CHECKS,
  approvalReply,
  approvalScope,
  canApprove,
  formatRemaining,
  handoffCopy,
} from './taskCardModel';

describe('approvalScope', () => {
  it('승인은 1회로 보낸다: always는 워커 resume에서 영구 허가가 되므로 카드가 그걸 말하기 전엔 안 보낸다', () => {
    expect(approvalScope()).toBe('once');
  });
});

describe('approvalReply', () => {
  it('승인은 범위를 말하지 않고 다음부터 묻지 않는다는 약속도 하지 않는다', () => {
    expect(approvalReply(true)).toBe('승인했어요. 이어서 진행할게요.');
  });

  it('취소는 제출하지 않았다고 말한다', () => {
    expect(approvalReply(false)).toBe('취소했어요. 제출하지 않았어요.');
  });
});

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

describe('handoffCopy', () => {
  it('손댈 화면이 있으면 직접 필요 딱지와 사유', () => {
    expect(handoffCopy('보안 문자는 직접 입력해 주세요', false)).toEqual({
      tag: '직접 필요',
      title: '보안 문자는 직접 입력해 주세요',
      body: '끝내면 Labre가 이어서 진행해요.',
      openLive: true,
    });
  });
  it('시간이 지나 멈춘 작업은 딱지 없이 멈춤 안내, 라이브 뷰 버튼 없음', () => {
    const c = handoffCopy('학생이 직접 해야 하는 단계입니다.', true);
    expect(c).toEqual({
      tag: null,
      title: '작업이 중간에 멈췄어요.',
      body: '시간이 오래 걸려서 멈췄어요. 다시 시키려면 대화에서 한 번 더 말씀해 주세요.',
      openLive: false,
    });
    expect(JSON.stringify(c)).not.toContain('직접');
  });
});
