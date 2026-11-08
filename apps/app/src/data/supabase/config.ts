// 제공자 선택. 기본은 목이고 번들에는 anon 키만 들어간다. service role 키는 거부한다.

export type DataConfig = { kind: 'mock' } | { kind: 'supabase'; url: string; anonKey: string };

export interface DataEnv {
  EXPO_PUBLIC_DATA_PROVIDER?: string;
  EXPO_PUBLIC_SUPABASE_URL?: string;
  EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
}

function jwtRole(token: string): string | null {
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}

export function readDataConfig(env: DataEnv): DataConfig {
  if (env.EXPO_PUBLIC_DATA_PROVIDER !== 'supabase') return { kind: 'mock' };
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error('supabase 제공자에는 URL과 anon 키가 필요하다');
  if (!url.startsWith('https://') && !url.startsWith('http://localhost')) {
    throw new Error('supabase URL은 https여야 한다');
  }
  const role = jwtRole(anonKey);
  // 새 형식 비밀 키와 JWT 형식 service_role 모두 막는다. anon이 아닌 JWT도 막는다.
  if (anonKey.startsWith('sb_secret_') || (role !== null && role !== 'anon')) {
    throw new Error('앱 번들에 anon 키가 아닌 키를 넣을 수 없다');
  }
  return { kind: 'supabase', url: url.replace(/\/$/, ''), anonKey };
}

export type ProviderChoice = DataConfig | { kind: 'misconfigured'; reason: string };

/**
 * 앱이 실제로 쓸 제공자. 데이터 연결 정보가 없는데 QA 빌드(EXPO_PUBLIC_QA=1)도 개발 모드(__DEV__)도
 * 아니면 조용히 목으로 가지 않고 misconfigured로 돌려, 앱이 오류 화면만 보이게 한다(실학생에게 목 데이터 노출 금지).
 * 값이 잘못된 경우(URL 형식, service role 키)도 같다.
 */
export function resolveProvider(
  env: DataEnv,
  flags: { qa: boolean; dev: boolean },
): ProviderChoice {
  let config: DataConfig;
  try {
    config = readDataConfig(env);
  } catch (e) {
    return { kind: 'misconfigured', reason: e instanceof Error ? e.message : '설정 오류' };
  }
  if (config.kind === 'mock' && !flags.qa && !flags.dev) {
    return { kind: 'misconfigured', reason: '데이터 연결 정보가 없는 빌드예요' };
  }
  return config;
}
