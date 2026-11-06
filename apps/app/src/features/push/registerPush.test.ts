import { describe, expect, it } from 'vitest';
import { apnsEnvironment, registerPush, unregisterPush, type PushDeps } from './registerPush';

const TOKEN = 'ab'.repeat(32);

function deps(over: Partial<PushDeps> = {}) {
  const calls: string[] = [];
  const d: PushDeps = {
    permission: async () => {
      calls.push('permission');
      return 'granted';
    },
    deviceToken: async () => {
      calls.push('token');
      return TOKEN;
    },
    register: async (t, env) => {
      calls.push(`register:${t}:${env}`);
    },
    remove: async (t) => {
      calls.push(`remove:${t}`);
    },
    environment: 'sandbox',
    ...over,
  };
  return { d, calls };
}

describe('apnsEnvironment', () => {
  it('기본은 sandbox, production만 따로 받고 그 밖은 거부', () => {
    expect(apnsEnvironment(undefined)).toBe('sandbox');
    expect(apnsEnvironment('')).toBe('sandbox');
    expect(apnsEnvironment('sandbox')).toBe('sandbox');
    expect(apnsEnvironment('production')).toBe('production');
    expect(apnsEnvironment('prod')).toBeNull();
  });
});

describe('registerPush', () => {
  it('권한 확인, 토큰 발급, 등록 순서로 부른다', async () => {
    const { d, calls } = deps();
    expect(await registerPush(d)).toBe('registered');
    expect(calls).toEqual(['permission', 'token', `register:${TOKEN}:sandbox`]);
  });
  it('권한이 허용이 아니면 토큰을 요청하지 않는다(거부해도 다시 묻지 않는다)', async () => {
    for (const p of ['denied', 'undetermined'] as const) {
      const { d, calls } = deps({ permission: async () => p });
      expect(await registerPush(d)).toBe('skipped');
      expect(calls).toEqual([]);
    }
  });
  it('환경 값이 잘못되면 등록하지 않는다', async () => {
    const { d, calls } = deps({ environment: 'prod' });
    expect(await registerPush(d)).toBe('skipped');
    expect(calls).toEqual([]);
  });
  it('토큰 모양이 16진수 64~200자가 아니면 보내지 않는다', async () => {
    for (const t of ['', 'zz'.repeat(40), 'ab'.repeat(10)]) {
      const { d, calls } = deps({ deviceToken: async () => t });
      expect(await registerPush(d)).toBe('failed');
      expect(calls.some((c) => c.startsWith('register'))).toBe(false);
    }
  });
  it('실패해도 던지지 않고 토큰을 오류 값에 싣지 않는다', async () => {
    const { d } = deps({
      register: async (t) => {
        throw new Error(`boom ${t}`);
      },
    });
    expect(await registerPush(d)).toBe('failed');
  });
});

describe('unregisterPush', () => {
  it('본인 토큰 행을 지운다', async () => {
    const { d, calls } = deps();
    await unregisterPush(d);
    expect(calls).toEqual(['permission', 'token', `remove:${TOKEN}`]);
  });
  it('권한이 없거나 실패해도 던지지 않는다', async () => {
    const a = deps({ permission: async () => 'denied' });
    await unregisterPush(a.d);
    expect(a.calls).toEqual([]);
    const b = deps({
      remove: async () => {
        throw new Error('x');
      },
    });
    await expect(unregisterPush(b.d)).resolves.toBeUndefined();
  });
});
