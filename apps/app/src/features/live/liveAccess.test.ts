import { describe, expect, it } from 'vitest';
import {
  fetchLiveUrl,
  fetchLiveUrlResult,
  type LiveAccessDeps,
  isKernelHost,
  liveHref,
  parseLiveUrl,
} from './liveAccess';

describe('isKernelHost', () => {
  it('https의 onkernel.com 하위 호스트만 허용', () => {
    expect(isKernelHost('https://live.onkernel.com/s1?x=1')).toBe(true);
    expect(isKernelHost('https://onkernel.com/')).toBe(true);
    expect(isKernelHost('http://live.onkernel.com/s1')).toBe(false);
    expect(isKernelHost('https://evil.com/')).toBe(false);
    expect(isKernelHost('https://onkernel.com.evil.com/')).toBe(false);
    expect(isKernelHost('https://evilonkernel.com/')).toBe(false);
    expect(isKernelHost('https://<가림:이메일>\\@live.onkernel.com/')).toBe(false);
    expect(isKernelHost('https://prod-iad-hypeman-10.kernel.sh:8443/browser/live?jwt=x')).toBe(
      true,
    );
    expect(isKernelHost('https://proxy.iad.onkernel.com:8443/browser/live?jwt=x')).toBe(true);
    expect(isKernelHost('https://api.onkernel.com')).toBe(true);
    expect(isKernelHost('http://prod-iad-hypeman-10.kernel.sh:8443')).toBe(false);
    expect(isKernelHost('https://kernel.sh.evil.example')).toBe(false);
    expect(isKernelHost('https://evilkernel.sh')).toBe(false);
    expect(isKernelHost('https://prod.kernel.sh:9999')).toBe(false);
    expect(isKernelHost('https://u:<가림:이메일>:8443')).toBe(false);
    expect(isKernelHost('wss://prod.kernel.sh:8443')).toBe(false);
    expect(isKernelHost('https://prod.kernel.sh.:8443')).toBe(false);
    expect(isKernelHost('https://prod_x.kernel.sh')).toBe(false);
    expect(isKernelHost('https://onkernel.com.evil.example')).toBe(false);
    expect(isKernelHost('about:blank')).toBe(false);
    expect(isKernelHost('javascript:alert(1)')).toBe(false);
    expect(isKernelHost('not a url')).toBe(false);
  });
});

describe('parseLiveUrl', () => {
  it('빈 값, 문자열이 아닌 값, 호스트 밖 주소는 null', () => {
    expect(parseLiveUrl(null)).toBeNull();
    expect(parseLiveUrl('')).toBeNull();
    expect(parseLiveUrl(5)).toBeNull();
    expect(parseLiveUrl('https://evil.com/x')).toBeNull();
    expect(parseLiveUrl('https://live.onkernel.com/s1')).toBe('https://live.onkernel.com/s1');
    const real = 'https://prod-iad-hypeman-10.kernel.sh:8443/browser/live?jwt=x';
    expect(parseLiveUrl(real)).toBe(real);
  });
});

describe('liveHref', () => {
  it('작업 id가 있으면 task 쿼리로', () => {
    expect(liveHref('t-1')).toBe('/live?task=t-1');
    expect(liveHref(null)).toBe('/live');
    expect(liveHref('../x')).toBe('/live');
  });
});

describe('fetchLiveUrl', () => {
  const mk = (body: string, ok = true) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return { ok, status: ok ? 200 : 500, text: async () => body } as Response;
    }) as unknown as typeof globalThis.fetch;
    return {
      calls,
      deps: <LiveAccessDeps>{
        url: 'https://<가림:supabase-주소>',
        anonKey: 'anon',
        getToken: async () => 'jwt',
        fetch,
      },
    };
  };
  it('RPC에 작업 id와 모드를 보내고 주소를 돌려준다', async () => {
    const { calls, deps } = mk('"https://live.onkernel.com/v"');
    expect(await fetchLiveUrl(deps, 't-1', 'view')).toBe('https://live.onkernel.com/v');
    expect(calls[0]!.url).toBe('https://<가림:supabase-주소>/rest/v1/rpc/handoff_live_view');
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ p_task_id: 't-1', p_mode: 'view' });
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer jwt');
  });
  it('실측 모양 주소를 RPC가 돌려주면 null이 아니다(L1)', async () => {
    const real = 'https://prod-iad-hypeman-10.kernel.sh:8443/browser/live?jwt=x';
    expect(await fetchLiveUrl(mk(JSON.stringify(real)).deps, 't-1', 'view')).toBe(real);
  });
  it('control 모드는 control로 요청한다', async () => {
    const { calls, deps } = mk('"https://live.onkernel.com/c"');
    await fetchLiveUrl(deps, 't-1', 'control');
    expect(JSON.parse(String(calls[0]!.init.body)).p_mode).toBe('control');
  });
  it('null 응답, 오류, 세션 없음, 잘못된 작업 id는 null이고 RPC를 부르지 않기도 한다', async () => {
    expect(await fetchLiveUrl(mk('null').deps, 't-1', 'view')).toBeNull();
    expect(await fetchLiveUrl(mk('', true).deps, 't-1', 'view')).toBeNull();
    expect(await fetchLiveUrl(mk('x', false).deps, 't-1', 'view')).toBeNull();
    const bad = mk('"https://live.onkernel.com/v"');
    expect(await fetchLiveUrl(bad.deps, '../x', 'view')).toBeNull();
    expect(bad.calls).toHaveLength(0);
    const noSession = mk('"https://live.onkernel.com/v"');
    noSession.deps.getToken = async () => null;
    expect(await fetchLiveUrl(noSession.deps, 't-1', 'view')).toBeNull();
    expect(noSession.calls).toHaveLength(0);
  });
});

describe('fetchLiveUrlResult(D-643): ready·none·error 세 갈래', () => {
  const mk = (body: string, ok = true) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return { ok, status: ok ? 200 : 500, text: async () => body } as Response;
    }) as unknown as typeof globalThis.fetch;
    return {
      calls,
      deps: <LiveAccessDeps>{
        url: 'https://<가림:supabase-주소>',
        anonKey: 'anon',
        getToken: async () => 'jwt',
        fetch,
      },
    };
  };
  it('ready: 주소를 돌려준다', async () => {
    const { calls, deps } = mk('"https://live.onkernel.com/v"');
    expect(await fetchLiveUrlResult(deps, 't-1', 'view')).toEqual({
      kind: 'ready',
      url: 'https://live.onkernel.com/v',
    });
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ p_task_id: 't-1', p_mode: 'view' });
  });
  it('none: 서버가 정상으로 답했는데 주소가 없다(null 본문, 빈 본문, 호스트 밖 주소)', async () => {
    expect(await fetchLiveUrlResult(mk('null').deps, 't-1', 'view')).toEqual({ kind: 'none' });
    expect(await fetchLiveUrlResult(mk('').deps, 't-1', 'view')).toEqual({ kind: 'none' });
    expect(await fetchLiveUrlResult(mk('"https://evil.com/x"').deps, 't-1', 'view')).toEqual({
      kind: 'none',
    });
  });
  it('none: 잘못된 작업 id는 요청을 보내지 않고 none', async () => {
    const bad = mk('"https://live.onkernel.com/v"');
    expect(await fetchLiveUrlResult(bad.deps, '../x', 'view')).toEqual({ kind: 'none' });
    expect(bad.calls).toHaveLength(0);
  });
  it('error: 토큰 없음(요청 없음)', async () => {
    const noSession = mk('"https://live.onkernel.com/v"');
    noSession.deps.getToken = async () => null;
    expect(await fetchLiveUrlResult(noSession.deps, 't-1', 'view')).toEqual({ kind: 'error' });
    expect(noSession.calls).toHaveLength(0);
  });
  it('error: fetch 예외, HTTP 500, 본문 파싱 실패', async () => {
    const boom = mk('x');
    boom.deps.fetch = (async () => {
      throw new Error('network');
    }) as unknown as typeof globalThis.fetch;
    expect(await fetchLiveUrlResult(boom.deps, 't-1', 'view')).toEqual({ kind: 'error' });
    expect(await fetchLiveUrlResult(mk('x', false).deps, 't-1', 'view')).toEqual({ kind: 'error' });
    expect(await fetchLiveUrlResult(mk('{not json').deps, 't-1', 'view')).toEqual({
      kind: 'error',
    });
  });
  it('getToken이 던져도 error', async () => {
    const m = mk('null');
    m.deps.getToken = async () => {
      throw new Error('auth');
    };
    expect(await fetchLiveUrlResult(m.deps, 't-1', 'control')).toEqual({ kind: 'error' });
  });
  it('fetchLiveUrl은 ready만 주소로, none·error는 null로 감싼다', async () => {
    expect(await fetchLiveUrl(mk('"https://live.onkernel.com/v"').deps, 't-1', 'view')).toBe(
      'https://live.onkernel.com/v',
    );
    expect(await fetchLiveUrl(mk('null').deps, 't-1', 'view')).toBeNull();
    expect(await fetchLiveUrl(mk('{not json').deps, 't-1', 'view')).toBeNull();
  });
});
