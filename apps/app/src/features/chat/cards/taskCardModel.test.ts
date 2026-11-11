import { describe, expect, it } from 'vitest';
import {
  AI_USE_CHECKS,
  approvalReply,
  approvalScope,
  canApprove,
  formatRemaining,
  stepMotion,
  stepTime,
  timelineRows,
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

describe('stepTime', () => {
  it('task_steps 시각을 서울 시각 HH:MM으로', () => {
    expect(stepTime('2026-03-04T00:05:00Z')).toBe('09:05');
    expect(stepTime('2026-03-04T15:41:12.123456+00:00')).toBe('00:41');
  });
  it('시각이 없거나 읽지 못하면 비운다(지어내지 않음)', () => {
    expect(stepTime(null)).toBeUndefined();
    expect(stepTime(undefined)).toBeUndefined();
    expect(stepTime('언젠가')).toBeUndefined();
  });
});

describe('timelineRows', () => {
  it('완료는 회색 점, 현재는 잉크 점+링+굵게, 다음은 빈 점·흐린 글자. 초록 없음', () => {
    const rows = timelineRows([
      { label: '공지 확인', state: 'done', time: '09:05' },
      { label: '작성', state: 'active' },
      { label: '제출', state: 'todo' },
    ]);
    expect(rows).toEqual([
      {
        key: '0-공지 확인',
        time: '09:05',
        label: '공지 확인',
        dot: 'done',
        bold: false,
        dim: false,
      },
      { key: '1-작성', time: '', label: '작성', dot: 'current', bold: true, dim: false },
      { key: '2-제출', time: '', label: '제출', dot: 'next', bold: false, dim: true },
    ]);
  });
});

describe('stepMotion', () => {
  it('점등은 150ms, 동작 줄이기면 크로스페이드만', () => {
    expect(stepMotion(false)).toEqual({ kind: 'pop', ms: 150 });
    expect(stepMotion(true)).toEqual({ kind: 'fade', ms: 150 });
  });
});
