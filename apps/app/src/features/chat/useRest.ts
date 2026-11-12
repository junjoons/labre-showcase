import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { DataProvider } from '../../data';
import { readResting, REST_POLL_MS } from './restNotice';

/** 화면이 열려 있는 동안 60초마다(앱이 앞에 있을 때만) 서비스 상태를 읽어 쉬는 중인지 돌려준다. */
export function useRest(data: DataProvider, enabled: boolean): boolean {
  const [resting, setResting] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const tick = () => {
      if (AppState.currentState !== 'active') return;
      void readResting(() => data.serviceStatus()).then((r) => alive && setResting(r));
    };
    tick();
    const id = setInterval(tick, REST_POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [data, enabled]);
  return resting;
}
