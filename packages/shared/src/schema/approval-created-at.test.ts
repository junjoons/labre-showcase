import { describe, expect, it } from 'vitest';
import { approvalSchema } from './index';

// D-641: approvals.created_at(051). DB가 채우는 값이라 optional, 옛 행·채울 근거가 없는 행은 null이다.
const base = {
  id: '<가림:uuid-299>',
  task_id: '<가림:uuid-300>',
  user_id: '00000000-0000-4000-8000-00000000000a',
  tier: 'human',
  action: 'captcha',
  summary: null,
  evidence: null,
  scope: null,
  status: 'pending',
  decided_at: null,
};

describe('approvalSchema.created_at', () => {
  it('created_at이 없는 옛 모양을 통과시킨다', () => {
    const r = approvalSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.success && 'created_at' in r.data).toBe(false);
  });
  it('ISO 문자열(오프셋·마이크로초 포함)을 통과시킨다', () => {
    for (const created_at of ['2026-03-04T01:00:00Z', '2026-03-04T01:00:00.123456+00:00']) {
      const r = approvalSchema.safeParse({ ...base, created_at });
      expect(r.success && r.data.created_at).toBe(created_at);
    }
  });
  it('null을 통과시킨다', () => {
    const r = approvalSchema.safeParse({ ...base, created_at: null });
    expect(r.success && r.data.created_at).toBeNull();
  });
  it('이상한 문자열은 거절한다', () => {
    expect(approvalSchema.safeParse({ ...base, created_at: 'yesterday' }).success).toBe(false);
    expect(approvalSchema.safeParse({ ...base, created_at: '' }).success).toBe(false);
  });
});
