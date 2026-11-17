// TestFlight 빌드 검사 함수. testflight-build.sh가 부르고 testflight-build.test.mjs가 시험한다.
// 비밀값은 출력하지 않는다(이름만 말한다).
import { existsSync, readFileSync } from 'node:fs';
import { createPublicKey } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECRET_NAME = /^(SUPABASE_SERVICE_ROLE_KEY|LABRE_.*)$/;
// 업로드 허락 플래그는 비밀이 아니다
const NOT_SECRET = new Set(['LABRE_RELEASE_UPLOAD_OK']);

const DEV_REF = '<가림:supabase-ref>';
const REF = /^[a-z0-9]{20}$/;
const INFRA = join(dirname(fileURLToPath(import.meta.url)), '../../infra');
// 테스트용으로 RELEASE_PROD_CONFIG로 다른 파일을 가리킬 수 있다(LABRE_*는 비밀 이름이라 쓰지 않는다)
const PROD_FILE = process.env.RELEASE_PROD_CONFIG || join(INFRA, 'prod.json');

const hostRef = (url) => /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(url || '')?.[1] ?? null;

// prod.json이 쓸 수 있는 운영 설정인지(자리표시자 TODO 거부). 틀린 점의 목록을 돌려준다.
export function checkProdFile(prod) {
  const errors = [];
  if (!REF.test(prod?.supabase?.ref ?? ''))
    errors.push('infra/prod.json의 supabase.ref가 비었거나 자리표시자');
  const b64 = prod?.injector?.publicKeySpkiB64;
  let ok = false;
  try {
    ok =
      typeof b64 === 'string' &&
      createPublicKey({ key: Buffer.from(b64, 'base64'), format: 'der', type: 'spki' })
        .asymmetricKeyType === 'rsa';
  } catch {}
  if (!ok) errors.push('infra/prod.json의 injector.publicKeySpkiB64가 비었거나 RSA 공개키가 아님');
  return errors;
}

export function checkEnv(env, prod = JSON.parse(readFileSync(PROD_FILE, 'utf8'))) {
  const errors = [];
  if (env.EXPO_PUBLIC_LABRE_ENV !== 'prod') errors.push('EXPO_PUBLIC_LABRE_ENV=prod 필요');
  errors.push(...checkProdFile(prod));
  const ref = hostRef(env.EXPO_PUBLIC_SUPABASE_URL);
  if (env.EXPO_PUBLIC_SUPABASE_URL && ref === null)
    errors.push('EXPO_PUBLIC_SUPABASE_URL이 <ref><가림:supabase-주소> 모양이 아님');
  if (ref === DEV_REF) errors.push('EXPO_PUBLIC_SUPABASE_URL이 개발 프로젝트를 가리킴');
  else if (ref !== null && REF.test(prod?.supabase?.ref ?? '') && ref !== prod.supabase.ref)
    errors.push('EXPO_PUBLIC_SUPABASE_URL의 ref가 infra/prod.json의 ref와 다름');
  if (env.EXPO_PUBLIC_DATA_PROVIDER !== 'supabase')
    errors.push('EXPO_PUBLIC_DATA_PROVIDER=supabase 필요');
  if (!env.EXPO_PUBLIC_SUPABASE_URL) errors.push('EXPO_PUBLIC_SUPABASE_URL 없음');
  if (!env.EXPO_PUBLIC_SUPABASE_ANON_KEY) errors.push('EXPO_PUBLIC_SUPABASE_ANON_KEY 없음');
  if (env.EXPO_PUBLIC_APNS_ENV !== 'production')
    errors.push('EXPO_PUBLIC_APNS_ENV=production 필요');
  if (env.EXPO_PUBLIC_QA) errors.push('EXPO_PUBLIC_QA가 셸에 있음(빼고 다시)');
  for (const k of Object.keys(env)) {
    if (SECRET_NAME.test(k) && !NOT_SECRET.has(k) && env[k] !== undefined && env[k] !== '') {
      errors.push(`비밀 이름 ${k}이(가) 셸에 있음(unset 후 다시)`);
    }
  }
  return errors;
}

function count(buf, needle) {
  let n = 0;
  for (const enc of ['utf8', 'utf16le']) {
    const b = Buffer.from(needle, enc);
    for (let i = buf.indexOf(b); i >= 0; i = buf.indexOf(b, i + b.length)) n++;
  }
  return n;
}

// 번들에서 키를 알아볼 조각. 운영 키는 prod.json의 base64가 그대로, 개발 키는 앱 상수의 hex로 들어간다.
const fragment = (s) => s.slice(64, 128);

// appDir: 내보낸 Labre.app 폴더. entitlementsXml: `codesign -d --entitlements :-` 출력.
// prod: infra/prod.json 내용. devKmsHex: 개발 주입기 공개키(SPKI DER hex).
export function checkBundle({ appDir, supabaseHost, entitlementsXml, prod, devKmsHex }) {
  const errors = [];
  const warnings = [];
  const bundlePath = join(appDir, 'main.jsbundle');
  if (!existsSync(bundlePath)) {
    errors.push('main.jsbundle 없음');
  } else {
    // Hermes 바이트코드는 한글 문자열을 UTF-16으로 담으므로 두 인코딩 모두 센다
    const js = readFileSync(bundlePath);
    const prodHost = `${prod?.supabase?.ref}<가림:supabase-주소>`;
    if (supabaseHost !== prodHost)
      errors.push(`빌드 주소(${supabaseHost})가 운영 설정(${prodHost})과 다름`);
    if (count(js, prodHost) < 1) errors.push(`번들에 운영 Supabase 호스트(${prodHost}) 없음`);
    if (count(js, DEV_REF) !== 0) errors.push('번들에 개발 Supabase ref가 있음');
    const prodKey = prod?.injector?.publicKeySpkiB64;
    if (typeof prodKey !== 'string' || prodKey.length < 128 || count(js, fragment(prodKey)) < 1)
      errors.push('번들에 운영 공개키 없음');
    if (!devKmsHex || devKmsHex.length < 128) errors.push('개발 공개키를 읽지 못함');
    else if (count(js, fragment(devKmsHex)) !== 0) errors.push('번들에 개발 공개키가 있음');
    if (count(js, 'qaRoute') !== 0) errors.push('번들에 qaRoute가 있음');
    if (count(js, 'service_role') !== 0) errors.push('번들에 service_role이 있음');
    if (count(js, 'AI 비서') < 1) errors.push("번들에 'AI 비서' 없음");
  }
  if (!/<key>aps-environment<\/key>\s*<string>production<\/string>/.test(entitlementsXml || '')) {
    errors.push('서명에 aps-environment=production 없음');
  }
  if (!(entitlementsXml || '').includes('com.apple.developer.applesignin')) {
    errors.push('서명에 com.apple.developer.applesignin 없음');
  }
  return { errors, warnings };
}

// Info.plist(xml) 검사: 권한 문구·백그라운드 오디오·버전·암호 수출 키
export function checkInfoPlist(xml, { version, build } = {}) {
  const errors = [];
  const warnings = [];
  if (!/<key>NSMicrophoneUsageDescription<\/key>\s*<string>[^<]+<\/string>/.test(xml))
    errors.push('Info.plist에 마이크 권한 문구 없음');
  if (!/<key>UIBackgroundModes<\/key>\s*<array>[\s\S]*?<string>audio<\/string>/.test(xml))
    errors.push('Info.plist에 UIBackgroundModes audio 없음');
  const face = xml.match(/<key>NSFaceIDUsageDescription<\/key>\s*<string>([^<]*)<\/string>/);
  if (!face || !/[가-힣]/.test(face[1])) errors.push('NSFaceIDUsageDescription이 한국어가 아님');
  if (/<key>NSLocalNetworkUsageDescription<\/key>/.test(xml))
    errors.push('Info.plist에 개발용 NSLocalNetworkUsageDescription이 남음');
  if (/<key>NSBonjourServices<\/key>/.test(xml))
    errors.push('Info.plist에 개발용 NSBonjourServices가 남음');
  if (version) {
    const m = xml.match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/);
    if (!m || m[1] !== version) errors.push(`CFBundleShortVersionString이 ${version}이 아님`);
  }
  if (build) {
    const m = xml.match(/<key>CFBundleVersion<\/key>\s*<string>([^<]*)<\/string>/);
    if (!m || m[1] !== String(build)) errors.push(`CFBundleVersion이 ${build}이 아님`);
  }
  if (!/<key>ITSAppUsesNonExemptEncryption<\/key>/.test(xml)) {
    warnings.push(
      'ITSAppUsesNonExemptEncryption 없음: App Store Connect 암호 질문에 답한 뒤 값을 넣는다(tester-release-plan 3절)',
    );
  }
  return { errors, warnings };
}

// CLI: node checks.mjs env | node checks.mjs app <appDir> <infoPlist.xml> <entitlements.xml> <version> <build>
if (import.meta.url === `file://${process.argv[1]}`) {
  const [mode, ...a] = process.argv.slice(2);
  let errors = [];
  let warnings = [];
  if (mode === 'env') {
    errors = checkEnv(process.env);
  } else if (mode === 'app') {
    const [appDir, infoXml, entXml, version, build] = a;
    const host = (process.env.EXPO_PUBLIC_SUPABASE_URL || '')
      .replace(/^https?:\/\//, '')
      .replace(/[/:].*$/, '');
    const b = checkBundle({
      appDir,
      supabaseHost: host,
      entitlementsXml: readFileSync(entXml, 'utf8'),
      prod: JSON.parse(readFileSync(PROD_FILE, 'utf8')),
      devKmsHex: createPublicKey(readFileSync(join(INFRA, 'kms-public.pem')))
        .export({ type: 'spki', format: 'der' })
        .toString('hex'),
    });
    const p = checkInfoPlist(readFileSync(infoXml, 'utf8'), { version, build });
    errors = [...b.errors, ...p.errors];
    warnings = p.warnings;
  } else {
    console.error('usage: checks.mjs env | app <appDir> <info.xml> <ent.xml> <version> <build>');
    process.exit(2);
  }
  for (const w of warnings) console.log(`경고: ${w}`);
  for (const e of errors) console.error(`실패: ${e}`);
  if (errors.length) process.exit(1);
  console.log(mode === 'env' ? '환경 검사 통과' : '내보낸 앱 검사 통과');
}
