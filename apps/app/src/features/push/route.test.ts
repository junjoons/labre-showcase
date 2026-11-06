import { describe, expect, it } from 'vitest';
import { pushTarget } from './route';

describe('pushTarget', () => {
  it('maps payload types to screens', () => {
    expect(pushTarget({ type: 'deadline', id: 'a1' })).toEqual({
      kind: 'route',
      href: '/deadline/a1',
    });
    expect(pushTarget({ type: 'check', id: 'a1' })).toEqual({
      kind: 'route',
      href: '/deadline/a1',
    });
    expect(pushTarget({ type: 'change' })).toEqual({ kind: 'route', href: '/' });
    expect(pushTarget({ type: 'weekly' })).toEqual({ kind: 'route', href: '/briefing' });
    expect(pushTarget({ type: 'week' })).toEqual({ kind: 'route', href: '/week' });
    // D-08 시험 푸시
    expect(pushTarget({ type: 'test', id: 'live-push' })).toEqual({ kind: 'route', href: '/' });
  });
  it('rejects bad input', () => {
    expect(pushTarget(null)).toBeNull();
    expect(pushTarget({ type: 'deadline' })).toBeNull();
    expect(pushTarget({ type: 'deadline', id: '../x' })).toBeNull();
    expect(pushTarget({ type: 'link', url: 'javascript:alert(1)' })).toBeNull();
    expect(pushTarget({ type: 'zzz' })).toBeNull();
  });
  it('external links only http(s)', () => {
    expect(pushTarget({ type: 'link', url: 'https://lms.ac.kr/x' })).toEqual({
      kind: 'external',
      url: 'https://lms.ac.kr/x',
    });
  });
});
