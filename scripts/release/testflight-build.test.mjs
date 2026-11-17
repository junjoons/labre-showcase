// 실행: node --test scripts/release/testflight-build.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkEnv, checkBundle, checkInfoPlist } from './checks.mjs';

const PROD_REF = 'abcdefghij0123456789';
const DEV_REF = '<가림:supabase-ref>';
const keyB64 = () =>
  generateKeyPairSync('rsa', { modulusLength: 2048 })
    .publicKey.export({ type: 'spki', format: 'der' })
    .toString('base64');
const PROD_KEY_B64 = keyB64();
const DEV_KEY_HEX = Buffer.from(keyB64(), 'base64').toString('hex');
const prodFile = { supabase: { ref: PROD_REF }, injector: { publicKeySpkiB64: PROD_KEY_B64 } };
const goodEnv = {
  EXPO_PUBLIC_LABRE_ENV: 'prod',
  EXPO_PUBLIC_DATA_PROVIDER: 'supabase',
  EXPO_PUBLIC_SUPABASE_URL: `https://${PROD_REF}<가림:supabase-주소>`,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'x',
  EXPO_PUBLIC_APNS_ENV: 'production',
};
const ent = (env) =>
  `<plist><dict><key>aps-environment</key><string>${env}</string><key>com.apple.developer.applesignin</key><array/></dict></plist>`;
const fakeApp = (js) => {
  const d = mkdtempSync(join(tmpdir(), 'tf-'));
  writeFileSync(join(d, 'main.jsbundle'), js);
  return d;
};
const goodJs = `https://${PROD_REF}<가림:supabase-주소> ${PROD_KEY_B64} AI 비서`;
const bundleOpts = (js, extra = {}) => ({
  appDir: fakeApp(js),
  supabaseHost: `${PROD_REF}<가림:supabase-주소>`,
  entitlementsXml: ent('production'),
  prod: prodFile,
  devKmsHex: DEV_KEY_HEX,
  ...extra,
});

test('환경: 정상이면 오류 없음', () => assert.deepEqual(checkEnv(goodEnv, prodFile), []));
test('환경: APNS_ENV 없으면 실패', () => {
  const { EXPO_PUBLIC_APNS_ENV, ...e } = goodEnv;
  assert.equal(checkEnv(e, prodFile).length, 1);
});
test('환경: 비밀 이름이 셸에 있으면 중단', () => {
  assert.equal(checkEnv({ ...goodEnv, SUPABASE_SERVICE_ROLE_KEY: 's' }, prodFile).length, 1);
  assert.equal(checkEnv({ ...goodEnv, LABRE_VAULT_KEY: 's' }, prodFile).length, 1);
  assert.equal(checkEnv({ ...goodEnv, LABRE_RELEASE_UPLOAD_OK: '1' }, prodFile).length, 0);
});
test('환경: EXPO_PUBLIC_LABRE_ENV가 prod가 아니면 실패', () => {
  const { EXPO_PUBLIC_LABRE_ENV, ...none } = goodEnv;
  assert.equal(checkEnv(none, prodFile).length, 1);
  assert.equal(checkEnv({ ...goodEnv, EXPO_PUBLIC_LABRE_ENV: 'dev' }, prodFile).length, 1);
});
test('환경: 주소가 개발 ref거나 prod.json ref와 다르면 실패', () => {
  for (const ref of [DEV_REF, 'zzzzzzzzzz0123456789']) {
    const e = { ...goodEnv, EXPO_PUBLIC_SUPABASE_URL: `https://${ref}<가림:supabase-주소>` };
    assert.ok(checkEnv(e, prodFile).length >= 1);
  }
});
test('환경: prod.json이 자리표시자거나 공개키가 아니면 실패', () => {
  const todo = { supabase: { ref: 'TODO' }, injector: { publicKeySpkiB64: 'TODO' } };
  assert.ok(checkEnv(goodEnv, todo).length >= 1);
  assert.ok(checkEnv(goodEnv, { ...prodFile, injector: { publicKeySpkiB64: 'TODO' } }).length >= 1);
});
test('환경: EXPO_PUBLIC_QA가 있으면 실패', () =>
  assert.equal(checkEnv({ ...goodEnv, EXPO_PUBLIC_QA: '1' }, prodFile).length, 1));
test('번들: 정상 통과', () => {
  assert.deepEqual(checkBundle(bundleOpts(goodJs)).errors, []);
});
test('번들: 한글이 UTF-16으로만 있어도(Hermes) AI 비서를 찾는다', () => {
  const d = mkdtempSync(join(tmpdir(), 'tf-'));
  writeFileSync(
    join(d, 'main.jsbundle'),
    Buffer.concat([
      Buffer.from(`${PROD_REF}<가림:supabase-주소> ${PROD_KEY_B64}`),
      Buffer.from('AI 비서', 'utf16le'),
    ]),
  );
  assert.deepEqual(checkBundle(bundleOpts('', { appDir: d })).errors, []);
});
test('번들: qaRoute·service_role 있으면 실패', () => {
  assert.equal(checkBundle(bundleOpts(goodJs + ' qaRoute')).errors.length, 1);
  assert.equal(checkBundle(bundleOpts(goodJs + ' service_role')).errors.length, 1);
});
test('번들: Supabase 호스트 없음·AI 비서 없음 각각 실패', () => {
  assert.equal(checkBundle(bundleOpts(`${PROD_KEY_B64} AI 비서`)).errors.length, 1);
  assert.equal(checkBundle(bundleOpts(`${PROD_REF}<가림:supabase-주소> ${PROD_KEY_B64}`)).errors.length, 1);
});
test('번들: 개발 Supabase ref가 한 번이라도 있으면 실패', () => {
  const r = checkBundle(bundleOpts(`${goodJs} ${DEV_REF}<가림:supabase-주소>`));
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /개발/);
});
test('번들: 운영 공개키가 없으면 실패', () => {
  const r = checkBundle(bundleOpts(`https://${PROD_REF}<가림:supabase-주소> AI 비서`));
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /운영 공개키/);
});
test('번들: 개발 공개키가 있으면 실패(UTF-16으로 있어도)', () => {
  assert.equal(checkBundle(bundleOpts(`${goodJs} ${DEV_KEY_HEX}`)).errors.length, 1);
  const d = mkdtempSync(join(tmpdir(), 'tf-'));
  writeFileSync(
    join(d, 'main.jsbundle'),
    Buffer.concat([Buffer.from(goodJs), Buffer.from(DEV_KEY_HEX, 'utf16le')]),
  );
  assert.equal(checkBundle(bundleOpts('', { appDir: d })).errors.length, 1);
});
test('번들: 빌드 때 넘긴 주소가 prod.json ref와 다르면 실패', () => {
  const r = checkBundle(bundleOpts(goodJs, { supabaseHost: '<가림:supabase-주소>' }));
  assert.ok(r.errors.length >= 1);
});
test('번들: aps-environment development면 실패', () => {
  const r = checkBundle(bundleOpts(goodJs, { entitlementsXml: ent('development') }));
  assert.equal(r.errors.length, 1);
});
const goodPlist = `<dict>
<key>NSMicrophoneUsageDescription</key><string>수업을 녹음해요</string>
<key>NSFaceIDUsageDescription</key><string>잠금 해제에 Face ID를 써요</string>
<key>UIBackgroundModes</key><array><string>audio</string></array>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleVersion</key><string>7</string></dict>`;
test('Info.plist: 정상이면 오류 없고 암호 키 없음은 경고만', () => {
  const r = checkInfoPlist(goodPlist, { version: '0.1.0', build: 7 });
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 1);
});
test('Info.plist: 영어 FaceID·개발용 로컬 네트워크·버전 불일치·오디오 누락 실패', () => {
  const bad =
    goodPlist
      .replace('잠금 해제에 Face ID를 써요', 'Allow x')
      .replace('<array><string>audio</string></array>', '<array/>') +
    '<key>NSLocalNetworkUsageDescription</key><string>x</string>';
  const r = checkInfoPlist(bad, { version: '0.2.0', build: 7 });
  assert.equal(r.errors.length, 4);
});
test('스크립트 --check-only: 환경이 틀리면 실패, 맞으면 통과', () => {
  const sh = new URL('./testflight-build.sh', import.meta.url).pathname;
  const f = join(mkdtempSync(join(tmpdir(), 'tf-')), 'prod.json');
  writeFileSync(f, JSON.stringify(prodFile));
  const base = { PATH: process.env.PATH, HOME: process.env.HOME, RELEASE_PROD_CONFIG: f };
  assert.notEqual(spawnSync('bash', [sh, '--check-only'], { env: base }).status, 0);
  assert.equal(spawnSync('bash', [sh, '--check-only'], { env: { ...base, ...goodEnv } }).status, 0);
  assert.notEqual(
    spawnSync('bash', [sh, '--check-only'], {
      env: { ...base, ...goodEnv, SUPABASE_SERVICE_ROLE_KEY: 'x' },
    }).status,
    0,
  );
});
test('스크립트 --check-only: 실제 infra/prod.json이 자리표시자면 실패(개발 값으로 떨어지지 않는다)', () => {
  const sh = new URL('./testflight-build.sh', import.meta.url).pathname;
  const base = { PATH: process.env.PATH, HOME: process.env.HOME };
  const real = JSON.parse(readFileSync(new URL('../../infra/prod.json', import.meta.url), 'utf8'));
  if (real.supabase?.ref === 'TODO') {
    const env = { ...base, ...goodEnv };
    assert.notEqual(spawnSync('bash', [sh, '--check-only'], { env }).status, 0);
  }
});
