// 실제 어댑터(expo-notifications, fetch)를 붙이는 곳. 실기기 없이는 돌려 볼 수 없어 테스트하지 않는다.
import * as Notifications from 'expo-notifications';
import { auth, supabaseTarget } from '../auth/appAuth';
import { registerPush, unregisterPush, type PushDeps } from './registerPush';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_ 값을 번들에 넣는다.
declare const process: { env: { EXPO_PUBLIC_APNS_ENV?: string } };

async function rest(path: string, init: { method: string; body?: unknown }): Promise<void> {
  if (!supabaseTarget) throw new Error('no supabase');
  const jwt = await auth.getToken();
  if (!jwt) throw new Error('no session');
  const res = await fetch(`${supabaseTarget.url}/rest/v1/${path}`, {
    method: init.method,
    headers: {
      apikey: supabaseTarget.anonKey,
      authorization: `Bearer ${jwt}`,
      'content-type': 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) throw new Error(`push ${res.status}`);
}

const deps: PushDeps = {
  permission: async () => (await Notifications.getPermissionsAsync()).status,
  deviceToken: async () => String((await Notifications.getDevicePushTokenAsync()).data),
  register: (token, environment) =>
    rest('rpc/register_device_token', {
      method: 'POST',
      body: { p_token: token, p_environment: environment },
    }),
  // RLS own_delete가 본인 행만 지운다.
  remove: (token) =>
    rest(`device_tokens?token=eq.${encodeURIComponent(token)}`, { method: 'DELETE' }),
  environment: process.env.EXPO_PUBLIC_APNS_ENV,
};

/** supabase 모드에서만 등록한다. 목 모드와 세션 없는 QA 빌드는 건너뛴다. */
export const registerDevicePush = () =>
  supabaseTarget ? registerPush(deps) : Promise.resolve('skipped' as const);
export const unregisterDevicePush = () =>
  supabaseTarget ? unregisterPush(deps) : Promise.resolve();
