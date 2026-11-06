// 원본 APNs 기기 토큰 등록. Expo push 토큰과 EAS projectId는 쓰지 않는다. 토큰은 로그에 남기지 않는다.
export type ApnsEnvironment = 'sandbox' | 'production';
export type PermissionState = 'granted' | 'denied' | 'undetermined';

export interface PushDeps {
  /** 권한 창을 띄우지 않고 현재 상태만 읽는다. 묻는 건 온보딩 Notify 화면이다(거부하면 다시 묻지 않는다). */
  permission(): Promise<PermissionState>;
  deviceToken(): Promise<string>;
  register(token: string, environment: ApnsEnvironment): Promise<void>;
  remove(token: string): Promise<void>;
  /** 빌드 값 EXPO_PUBLIC_APNS_ENV */
  environment: string | undefined;
}

/** 비어 있으면 sandbox. app.json의 aps-environment(development)와 맞춘 기본값이다. */
export function apnsEnvironment(raw: string | undefined): ApnsEnvironment | null {
  if (raw === undefined || raw === '' || raw === 'sandbox') return 'sandbox';
  return raw === 'production' ? 'production' : null;
}

const HEX_TOKEN = /^[0-9a-f]{64,200}$/i;

export async function registerPush(d: PushDeps): Promise<'registered' | 'skipped' | 'failed'> {
  const environment = apnsEnvironment(d.environment);
  if (!environment) return 'skipped';
  try {
    if ((await d.permission()) !== 'granted') return 'skipped';
    const token = await d.deviceToken();
    if (!HEX_TOKEN.test(token)) return 'failed';
    await d.register(token, environment);
    return 'registered';
  } catch {
    return 'failed';
  }
}

/** 로그아웃 때 이 기기의 본인 토큰 행을 지운다. 실패해도 로그아웃을 막지 않는다. */
export async function unregisterPush(d: PushDeps): Promise<void> {
  try {
    if ((await d.permission()) !== 'granted') return;
    const token = await d.deviceToken();
    if (HEX_TOKEN.test(token)) await d.remove(token.toLowerCase());
  } catch {
    // 지우지 못한 행은 워커의 410 정리와 20개 상한이 처리한다.
  }
}
