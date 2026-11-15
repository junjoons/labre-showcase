import { describe, expect, it } from 'vitest';
import type { KeyValueStore } from './onboardingStore';
import {
  TESTER_NOTICE,
  isTester,
  markNoticeSeen,
  noticeLinks,
  shouldShowNotice,
} from './testerNotice';

const deviceStore = (): KeyValueStore => {
  const saved: Record<string, unknown> = {};
  return { get: (k) => saved[k], set: (v) => void Object.assign(saved, v) };
};

describe('테스터 안내', () => {
  it('LMS 글 저장 한 줄과 끄는 말이 있다', () => {
    const line = TESTER_NOTICE.lines.find((l) => l.includes('LMS 글을 저장'));
    expect(line).toBeDefined();
    expect(line).toContain('이제 보내지 마');
    expect(line).toMatch(/[.]$/);
  });
  it('테스터 빌드가 아니면 보이지 않는다', () => {
    expect(isTester({})).toBe(false);
    expect(shouldShowNotice(deviceStore(), { tester: '0' })).toBe(false);
  });
  it('테스터 빌드에서 한 번만 보인다(재실행 뒤에도)', () => {
    const store = deviceStore();
    expect(shouldShowNotice(store, { tester: '1' })).toBe(true);
    markNoticeSeen(store);
    expect(shouldShowNotice(store, { tester: '1' })).toBe(false);
  });
  it('주소가 비면 그 줄은 없다', () => {
    expect(noticeLinks({ tester: '1', noticeUrl: '', feedbackUrl: '  ' })).toEqual({
      notice: null,
      feedback: null,
    });
    expect(
      noticeLinks({ noticeUrl: 'https://a.example/n', feedbackUrl: 'https://a.example/f' }),
    ).toEqual({
      notice: 'https://a.example/n',
      feedback: 'https://a.example/f',
    });
  });
});
