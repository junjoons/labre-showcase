import { describe, expect, it } from 'vitest';
import type { AuthSource } from '../auth/authSource';
import { withPushCleanup } from './pushAuth';

describe('withPushCleanup', () => {
  it('로그아웃 전에 토큰 행을 지우고, 지우기가 실패해도 로그아웃한다', async () => {
    const order: string[] = [];
    const base: AuthSource = {
      required: true,
      current: () => ({ status: 'signedIn', userId: 'u' }),
      getToken: async () => 't',
      signOut: async () => {
        order.push('signOut');
      },
      subscribe: () => () => undefined,
    };
    const ok = withPushCleanup(base, async () => {
      order.push('cleanup');
    });
    await ok.signOut();
    expect(order).toEqual(['cleanup', 'signOut']);
    order.length = 0;
    const bad = withPushCleanup(base, async () => {
      throw new Error('x');
    });
    await bad.signOut();
    expect(order).toEqual(['signOut']);
    expect(bad.required).toBe(true);
    expect(await bad.getToken()).toBe('t');
  });
});
