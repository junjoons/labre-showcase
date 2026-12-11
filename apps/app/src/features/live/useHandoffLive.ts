import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { auth, supabaseTarget } from '../auth/appAuth';
import { liveLifecycle } from './liveLifecycle';
import { fetchLiveUrlResult, type LiveAccessMode } from './liveAccess';

export type HandoffLive =
  | { phase: 'loading' }
  | { phase: 'none' }
  | { phase: 'error' }
  /** gen: 주소를 새로 받을 때마다 늘어나는 번호(WebView key·덮개를 처음부터 돌리는 데 쓴다) */
  | { phase: 'ready'; url: string; mode: LiveAccessMode; gen: number };

// 주소는 이 state(메모리)에만 둔다. 화면을 떠나거나 앱이 백그라운드로 가면 버리고(inactive는 유지), 백그라운드에서 돌아오면 보기 주소를 다시 받는다.
export function useHandoffLive(taskId: string) {
  const [state, setState] = useState<HandoffLive>({ phase: 'loading' });
  const seq = useRef(0);
  const lastMode = useRef<LiveAccessMode>('view');

  const load = useCallback(
    async (mode: LiveAccessMode) => {
      const mine = ++seq.current;
      lastMode.current = mode;
      if (!supabaseTarget) return setState({ phase: 'none' });
      const r = await fetchLiveUrlResult(
        { ...supabaseTarget, getToken: () => auth.getToken() },
        taskId,
        mode,
      );
      if (mine !== seq.current) return; // 그 사이 버려졌거나 다른 요청이 있었다
      setState(
        r.kind === 'ready'
          ? { phase: 'ready', url: r.url, mode, gen: mine }
          : r.kind === 'error'
            ? { phase: 'error' }
            : { phase: 'none' },
      );
    },
    [taskId],
  );

  /** 다시 시도: 지금 모드로 주소를 다시 받는다(받는 동안 연결하는 중으로 돌아간다) */
  const retry = useCallback(() => {
    setState({ phase: 'loading' });
    return load(lastMode.current);
  }, [load]);

  useEffect(() => {
    void load('view');
    let prev: string = AppState.currentState ?? 'active';
    const sub = AppState.addEventListener('change', (s) => {
      const t = liveLifecycle(prev, s);
      prev = s;
      if (t.discard) {
        seq.current++;
        setState({ phase: 'loading' });
      }
      if (t.reload) void load('view');
    });
    return () => {
      seq.current++;
      sub.remove();
    };
  }, [load]);

  return { state, load, retry };
}
