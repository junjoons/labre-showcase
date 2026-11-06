import { useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { registerDevicePush } from './pushRuntime';

// 로그인된 세션이 생길 때마다(앱 시작 포함) 기기 토큰을 다시 등록해 last_seen_at을 갱신한다.
export function usePushRegistration() {
  const { status, userId } = useAuth();
  useEffect(() => {
    if (status === 'signedIn' && userId) void registerDevicePush();
  }, [status, userId]);
}
