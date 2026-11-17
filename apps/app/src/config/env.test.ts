import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DEV_KMS_PUBLIC_KEY_SPKI_HEX } from './devKmsKey';
import { appEnv, guardProvider, resolveEnvConfig } from './env';

const DEV_REF = '<가림:supabase-ref>';
const PROD_REF = 'abcdefghij0123456789';
const spki = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({
  type: 'spki',
  format: 'der',
});
const PROD_KEY_B64 = spki.toString('base64');
const PROD_KEY_HEX = spki.toString('hex');
const prodFile = { supabase: { ref: PROD_REF }, injector: { publicKeySpkiB64: PROD_KEY_B64 } };
const placeholder = { supabase: { ref: 'TODO' }, injector: { publicKeySpkiB64: 'TODO' } };
const url = (ref: string) => `https://${ref}<가림:supabase-주소>`;

describe('빌드 환경 설정', () => {
  it('dev(기본)에 개발 주소면 개발 키를 쓴다', () => {
    for (const labreEnv of [undefined, 'dev']) {
      const r = resolveEnvConfig({
        labreEnv,
        supabaseUrl: url(DEV_REF),
        prod: prodFile,
        devKmsHex: DEV_KMS_PUBLIC_KEY_SPKI_HEX,
      });
      expect(r).toEqual({
        ok: true,
        env: 'dev',
        supabaseRef: DEV_REF,
        kmsPublicKeySpkiHex: DEV_KMS_PUBLIC_KEY_SPKI_HEX,
      });
    }
  });

  it('dev는 주소가 없어도(목·QA) 개발 키를 쓴다', () => {
    const r = resolveEnvConfig({
      prod: placeholder,
      devKmsHex: DEV_KMS_PUBLIC_KEY_SPKI_HEX,
    });
    expect(r.ok && r.kmsPublicKeySpkiHex).toBe(DEV_KMS_PUBLIC_KEY_SPKI_HEX);
  });

  it('dev 빌드가 운영 Supabase 주소를 가리키면 거부한다', () => {
    const r = resolveEnvConfig({
      labreEnv: 'dev',
      supabaseUrl: url(PROD_REF),
      prod: prodFile,
      devKmsHex: DEV_KMS_PUBLIC_KEY_SPKI_HEX,
    });
    expect(r.ok).toBe(false);
  });

  it('prod에 운영 주소면 운영 공개키를 쓴다', () => {
    const r = resolveEnvConfig({
      labreEnv: 'prod',
      supabaseUrl: url(PROD_REF),
      prod: prodFile,
      devKmsHex: null,
    });
    expect(r).toEqual({
      ok: true,
      env: 'prod',
      supabaseRef: PROD_REF,
      kmsPublicKeySpkiHex: PROD_KEY_HEX,
    });
  });

  it('prod에 다른 ref(개발 포함)나 주소 없음이면 개발 키로 떨어지지 않고 거부한다', () => {
    for (const supabaseUrl of [
      url(DEV_REF),
      url('zzzzzzzzzz0123456789'),
      undefined,
      'http://localhost:54321',
    ]) {
      const r = resolveEnvConfig({
        labreEnv: 'prod',
        supabaseUrl,
        prod: prodFile,
        devKmsHex: null,
      });
      expect(r.ok).toBe(false);
    }
  });

  it('prod인데 prod.json이 자리표시자거나 모양이 틀리면 거부한다', () => {
    const bad = [
      placeholder,
      { supabase: { ref: PROD_REF }, injector: { publicKeySpkiB64: 'TODO' } },
      { supabase: { ref: 'TODO' }, injector: { publicKeySpkiB64: PROD_KEY_B64 } },
      { supabase: { ref: PROD_REF }, injector: { publicKeySpkiB64: '!!not base64!!' } },
      {
        supabase: { ref: PROD_REF },
        injector: { publicKeySpkiB64: spki.subarray(0, 100).toString('base64') },
      },
      {},
    ];
    for (const prod of bad) {
      const r = resolveEnvConfig({
        labreEnv: 'prod',
        supabaseUrl: url(PROD_REF),
        prod,
        devKmsHex: null,
      });
      expect(r.ok).toBe(false);
    }
  });

  it('알 수 없는 환경 이름은 거부한다', () => {
    const r = resolveEnvConfig({
      labreEnv: 'staging',
      supabaseUrl: url(DEV_REF),
      prod: prodFile,
      devKmsHex: DEV_KMS_PUBLIC_KEY_SPKI_HEX,
    });
    expect(r.ok).toBe(false);
  });

  it('이 시험 환경(dev 기본)의 실제 설정은 개발 키다', () => {
    expect(appEnv.ok && appEnv.env).toBe('dev');
    expect(appEnv.ok && appEnv.kmsPublicKeySpkiHex).toBe(DEV_KMS_PUBLIC_KEY_SPKI_HEX);
  });
});

describe('guardProvider', () => {
  const ok = { kind: 'mock' } as const;
  it('설정이 맞으면 그대로 둔다', () => {
    expect(
      guardProvider(ok, { ok: true, env: 'dev', supabaseRef: null, kmsPublicKeySpkiHex: 'ab' }),
    ).toBe(ok);
  });
  it('설정이 틀리면 환경 이름 없는 문구로 misconfigured가 된다', () => {
    const r = guardProvider(ok, { ok: false, reason: 'prod 운영 ref 불일치' });
    expect(r.kind).toBe('misconfigured');
    expect(JSON.stringify(r)).not.toMatch(/prod|dev|ref/);
  });
});
