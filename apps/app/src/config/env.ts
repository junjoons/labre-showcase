// 빌드 환경(dev·prod)별 Supabase 주소와 주입기 공개키를 한곳에서 정한다.
// EXPO_PUBLIC_LABRE_ENV: dev(기본) | prod. prod는 infra/prod.json의 값만 쓰고, 어긋나면 조용히 dev 키로 떨어지지 않고 오류다.
// 비밀값(service role, 개인키)은 여기 없다.
import prodFile from '../../../../infra/prod.json';
import type { ProviderChoice } from '../data/supabase/config';

declare const process: {
  env: {
    EXPO_PUBLIC_LABRE_ENV?: string;
    EXPO_PUBLIC_SUPABASE_URL?: string;
  };
};
declare const require: (path: string) => { DEV_KMS_PUBLIC_KEY_SPKI_HEX: string };

export type EnvConfig =
  | { ok: true; env: 'dev' | 'prod'; supabaseRef: string | null; kmsPublicKeySpkiHex: string }
  | { ok: false; reason: string };

export interface EnvInput {
  labreEnv?: string;
  supabaseUrl?: string;
  prod: { supabase?: { ref?: unknown }; injector?: { publicKeySpkiB64?: unknown } };
  /** 개발 공개키. prod 빌드에서는 번들에 넣지 않으므로 null. */
  devKmsHex?: string | null;
}

const REF = /^[a-z0-9]{20}$/;
const fail = (reason: string): EnvConfig => ({ ok: false, reason });

function urlRef(url: string | undefined): string | null {
  const m = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(url ?? '');
  return m ? (m[1] as string) : null;
}

// SPKI DER base64 -> hex. RSA SPKI는 30 82로 시작하고 2048비트 이상이면 290바이트를 넘는다.
function spkiB64ToHex(b64: unknown): string | null {
  if (typeof b64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length % 4 !== 0) {
    return null;
  }
  const bin = globalThis.atob(b64);
  if (bin.length < 290 || bin.charCodeAt(0) !== 0x30 || bin.charCodeAt(1) !== 0x82) return null;
  let hex = '';
  for (let i = 0; i < bin.length; i++) hex += bin.charCodeAt(i).toString(16).padStart(2, '0');
  return hex;
}

export function resolveEnvConfig(input: EnvInput): EnvConfig {
  const name = input.labreEnv === undefined || input.labreEnv === '' ? 'dev' : input.labreEnv;
  const ref = urlRef(input.supabaseUrl);
  const prodRef = input.prod.supabase?.ref;
  if (name === 'dev') {
    if (!input.devKmsHex) return fail('개발 공개키가 없다');
    if (ref !== null && ref === prodRef) return fail('개발 빌드가 운영 Supabase를 가리킨다');
    return { ok: true, env: 'dev', supabaseRef: ref, kmsPublicKeySpkiHex: input.devKmsHex };
  }
  if (name !== 'prod')
    return fail(`EXPO_PUBLIC_LABRE_ENV는 dev 또는 prod여야 한다(받은 값 ${name})`);
  if (typeof prodRef !== 'string' || !REF.test(prodRef)) {
    return fail('infra/prod.json의 supabase.ref가 비어 있거나 자리표시자다');
  }
  const hex = spkiB64ToHex(input.prod.injector?.publicKeySpkiB64);
  if (hex === null)
    return fail('infra/prod.json의 injector.publicKeySpkiB64가 비어 있거나 공개키가 아니다');
  if (ref !== prodRef)
    return fail('EXPO_PUBLIC_SUPABASE_URL의 ref가 infra/prod.json의 ref와 다르다');
  return { ok: true, env: 'prod', supabaseRef: prodRef, kmsPublicKeySpkiHex: hex };
}

// 정적 접근이어야 Metro가 값을 번들에 넣고, prod 빌드에서는 개발 공개키 파일이 번들에서 빠진다.
export const appEnv: EnvConfig = resolveEnvConfig({
  labreEnv: process.env.EXPO_PUBLIC_LABRE_ENV,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  prod: prodFile,
  devKmsHex:
    process.env.EXPO_PUBLIC_LABRE_ENV === 'prod'
      ? null
      : require('./devKmsKey').DEV_KMS_PUBLIC_KEY_SPKI_HEX,
});

/** 환경 설정이 틀린 빌드는 앱이 오류 화면만 보이게 한다. 화면 문구에는 환경 이름을 쓰지 않는다. */
export function guardProvider(choice: ProviderChoice, env: EnvConfig): ProviderChoice {
  if (env.ok) return choice;
  console.error(`[labre] 빌드 환경 설정 오류: ${env.reason}`);
  return { kind: 'misconfigured', reason: '빌드 설정이 맞지 않는 빌드예요' };
}
