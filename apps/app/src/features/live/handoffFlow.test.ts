import { describe, expect, it, vi } from 'vitest';
import { SupabaseProvider } from '../../data/supabase/SupabaseProvider';
import { fetchLiveUrl } from './liveAccess';
import { HANDOFF_TIMEOUT_NOTICE, finishFlow, takeOverFlow } from './handoffFlow';

const TASK = '<가림:uuid-10>';

// 가짜 서버: RPC 이름별 응답을 정해 두고 요청을 센다.
function world(rpc: Record<string, boolean>) {
  const hits: string[] = [];
  const fetchFn = async (url: string) => {
    const name = url.split('/rpc/')[1]!;
    hits.push(name);
    const body = name === 'handoff_live_view' ? 'https://live.onkernel.com/s?jwt=x' : rpc[name];
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  };
  const deps = {
    url: 'https://<가림:supabase-주소>',
    anonKey: 'anon',
    getToken: async () => 'user-jwt',
    fetch: fetchFn as unknown as typeof fetch,
  };
  const p = new SupabaseProvider(deps);
  const load = vi.fn(async (mode: 'view' | 'control') => {
    await fetchLiveUrl(deps, TASK, mode);
  });
  return { p, hits, load };
}

describe('넘겨받기 시간 초과 문구', () => {
  it('학생에게 다시 말해 달라고 넘기지 않고 해요체 한 문장 이상이다', () => {
    expect(HANDOFF_TIMEOUT_NOTICE).toBe(
      '직접 하셔야 하는 단계에서 기다리다 멈췄어요. 준비되시면 이어서 할 수 있어요.',
    );
    for (const w of ['다시 말씀', '다시 말해', '다시 시키려면', '한 번 더 말씀']) {
      expect(HANDOFF_TIMEOUT_NOTICE).not.toContain(w);
    }
    expect(HANDOFF_TIMEOUT_NOTICE).toMatch(/요\.$/);
  });
});

describe('넘겨받기 왕복(막힘 → 직접 풀기 → 이어서 진행)', () => {
  it('내가 할게 → 다 했어요: 요청이 한 번씩, 조작 주소를 받고 화면을 닫는다', async () => {
    const w = world({ handoff_take_over: true, handoff_finish: true });
    expect(await takeOverFlow(w.p, TASK, w.load)).toEqual({ notice: null });
    expect(w.load).toHaveBeenCalledWith('control');
    expect(await finishFlow(w.p, TASK)).toEqual({ back: true, notice: null });
    expect(w.hits).toEqual(['handoff_take_over', 'handoff_live_view', 'handoff_finish']);
  });

  it('내가 할게가 false면 시간 초과 문구, 조작 주소 요청 0', async () => {
    const w = world({ handoff_take_over: false });
    expect(await takeOverFlow(w.p, TASK, w.load)).toEqual({ notice: HANDOFF_TIMEOUT_NOTICE });
    expect(w.load).not.toHaveBeenCalled();
    expect(w.hits).toEqual(['handoff_take_over']);
  });

  it('다 했어요가 false면 닫지 않고 같은 문구', async () => {
    const w = world({ handoff_finish: false });
    expect(await finishFlow(w.p, TASK)).toEqual({ back: false, notice: HANDOFF_TIMEOUT_NOTICE });
  });
});
