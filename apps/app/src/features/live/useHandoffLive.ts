import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { auth, supabaseTarget } from '../auth/appAuth';
import { liveLifecycle } from './liveLifecycle';
import { fetchLiveUrl, type LiveAccessMode } from './liveAccess';

export type HandoffLive =
  { phase: 'loading' } | { phase: 'none' } | { phase: 'ready'; url: string; mode: LiveAccessMode };

// 주소는 이 state(메모리)에만 둔다. 화면을 떠나거나 앱이 백그라운드로 가면 버리고(inactive는 유지), 백그라운드에서 돌아오면 보기 주소를 다시 받는다.
export function useHandoffLive(taskId: string) {
  const [state, setState] = useState<HandoffLive>({ phase: 'loading' });
  const seq = useRef(0);

  const load = useCallback(
    async (mode: LiveAccessMode) => {
      const mine = ++seq.current;
      if (!supabaseTarget) return setState({ phase: 'none' });
      const url = await fetchLiveUrl(
        { ...supabaseTarget, getToken: () => auth.getToken() },
        taskId,
        mode,
      );
      if (mine !== seq.current) return; // 그 사이 버려졌거나 다른 요청이 있었다
      setState(url ? { phase: 'ready', url, mode } : { phase: 'none' });
    },
    [taskId],
  );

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

  return { state, load };
}
