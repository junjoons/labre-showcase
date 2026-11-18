import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthRequestError } from '../auth/gotrue';
import {
  deletionFailText,
  runAccountDeletion,
  type AccountDeletionDeps,
  type AccountDeletionResult,
} from './accountDeletion';

// 가짜 값. 실제 Apple 코드가 아니다.
const CODE = 'c0de.fake-apple-authorization-code-0001';

function setup(over: Partial<AccountDeletionDeps> = {}) {
  const log: string[] = [];
  const requested: string[] = [];
  const deps: AccountDeletionDeps = {
    subject: async () => {
      log.push('subject');
      return 'apple-sub';
    },
    reauth: async () => {
      log.push('reauth');
      return { user: 'apple-sub', code: CODE };
    },
    request: async (code) => {
      log.push('request');
      requested.push(code);
    },
    eraseDevice: async () => {
      log.push('eraseDevice');
    },
    signOut: async () => {
      log.push('signOut');
    },
    ...over,
  };
  return { deps, log, requested };
}

afterEach(() => vi.restoreAllMocks());

describe('계정 삭제 흐름', () => {
  it('확인 뒤 순서대로: 재인증 -> 접수 -> 로컬 지우기 -> 로그아웃, 코드는 접수 인자로만 간다', async () => {
    const { deps, log, requested } = setup();
    expect(await runAccountDeletion(deps)).toBe('accepted');
    expect(log).toEqual(['subject', 'reauth', 'request', 'eraseDevice', 'signOut']);
    expect(requested).toEqual([CODE]);
  });

  it('재인증을 취소하면 아무것도 지우지 않는다', async () => {
    const { deps, log } = setup({ reauth: async () => null });
    expect(await runAccountDeletion(deps)).toBe('canceled');
    expect(log).toEqual(['subject']);
  });

  it('재인증이 실패해도 지우지 않는다', async () => {
    const { deps, log } = setup({
      reauth: async () => {
        throw new Error('apple');
      },
    });
    expect(await runAccountDeletion(deps)).toBe('failed');
    expect(log).toEqual(['subject']);
  });

  it('다른 Apple ID면 접수도 지우기도 없이 중단한다', async () => {
    const { deps, log } = setup({
      reauth: async () => ({ user: 'other-apple-sub', code: CODE }),
    });
    expect(await runAccountDeletion(deps)).toBe('mismatch');
    expect(log).toEqual(['subject']);
  });

  it('계정의 Apple ID를 모르면(null) 비교하지 않고 진행한다', async () => {
    const { deps, requested } = setup({ subject: async () => null });
    expect(await runAccountDeletion(deps)).toBe('accepted');
    expect(requested).toEqual([CODE]);
  });

  it('네트워크가 없으면 재인증을 시작하지 않는다', async () => {
    const reauth = vi.fn();
    const { deps, log } = setup({
      subject: async () => {
        throw new AuthRequestError('unavailable', 'x');
      },
      reauth,
    });
    expect(await runAccountDeletion(deps)).toBe('offline');
    expect(reauth).not.toHaveBeenCalled();
    expect(log).toEqual([]);
  });

  it('서버가 세션을 거부하는 등 그 밖의 확인 실패는 failed, 아무것도 지우지 않는다', async () => {
    const { deps, log } = setup({
      subject: async () => {
        throw new AuthRequestError('rejected', 'x');
      },
    });
    expect(await runAccountDeletion(deps)).toBe('failed');
    expect(log).toEqual([]);
  });

  it('접수가 실패하면 로컬을 지우지도 로그아웃하지도 않는다(반쯤 지워진 상태 금지)', async () => {
    const { deps, log } = setup({
      request: async () => {
        log.push('request');
        throw new Error('supabase 500: rpc/request_account_deletion');
      },
    });
    expect(await runAccountDeletion(deps)).toBe('failed');
    expect(log).toEqual(['subject', 'reauth', 'request']);
  });

  it('체험 모드 학생도 같은 흐름이다(흐름은 프로필을 보지 않는다)', async () => {
    const { deps, log } = setup();
    expect(await runAccountDeletion(deps)).toBe('accepted');
    expect(log).toContain('request');
  });

  it('접수된 뒤 로컬 지우기가 실패해도 로그아웃까지 간다', async () => {
    const { deps, log } = setup({
      eraseDevice: async () => {
        throw new Error('disk');
      },
    });
    expect(await runAccountDeletion(deps)).toBe('accepted');
    expect(log).toEqual(['subject', 'reauth', 'request', 'signOut']);
  });

  it('코드를 로그에 남기지 않고, 어떤 결과 문구에도 싣지 않는다', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    const results: AccountDeletionResult[] = [];
    results.push(await runAccountDeletion(setup().deps));
    results.push(
      await runAccountDeletion(
        setup({
          request: async () => {
            throw new Error(CODE);
          },
        }).deps,
      ),
    );
    for (const s of spies) expect(s).not.toHaveBeenCalled();
    for (const r of results) expect(deletionFailText(r) ?? '').not.toContain(CODE);
  });
});

describe('실패 문구', () => {
  it('접수·취소에는 없고 실패마다 아무것도 지우지 않았다고 알린다', () => {
    expect(deletionFailText('accepted')).toBeNull();
    expect(deletionFailText('canceled')).toBeNull();
    for (const r of ['offline', 'mismatch', 'failed'] as const) {
      expect(deletionFailText(r)).toContain('아무것도 지우지 않았');
    }
  });
});
