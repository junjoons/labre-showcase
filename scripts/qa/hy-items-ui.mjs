// node --env-file=.env.local scripts/qa/hy-items-ui.mjs
// labre-dev 개발자 계정의 이번 주 LMS 마감 건수를 세고, 그 계정으로 시뮬레이터 앱(QA 빌드, Supabase 모드)을 열어
// 이번 주 화면의 "남은 마감 N건"을 XCUITest(E2E_RealItems)로 확인한다. 건수와 통과 여부만 출력한다.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { register } from 'node:module';
import { join, resolve } from 'node:path';

register('../../evals/live/browser/hooks.mjs', import.meta.url);
const { admin, backendOf, findDevUser } = await import('../../services/worker/live/hy-items-db.ts');
const { weekStart } = await import('../../packages/shared/src/date/seoul.ts');

const ROOT = resolve(import.meta.dirname, '../..');
const QA = join(ROOT, '.qa');
const UDID = process.env.QA_UDID ?? '<가림:uuid-10>';
const DAY = 86400000;

const b = backendOf(process.env);
if (!b) {
  console.error('[hy-items-ui] Supabase 키가 필요하다');
  process.exit(2);
}
const call = admin(b);
const userId = await findDevUser(call);
if (!userId) {
  console.error('[hy-items-ui] 개발자 계정이 없다. pnpm live:hy-items를 먼저 돌린다');
  process.exit(2);
}

// 앱 getWeek와 같은 구간·조건: 이번 주 월요일 00:00(서울)부터 7일, 신고하지 않은 행
const from = new Date(`${weekStart(new Date())}T00:00:00+09:00`);
const to = new Date(from.getTime() + 7 * DAY);
async function countBetween(a, z) {
  const res = await call(
    `/rest/v1/user_items?select=id&user_id=eq.${userId}&kind=eq.lms&response=is.null&due_at=gte.${a.toISOString()}&due_at=lt.${z.toISOString()}`,
  );
  if (!res.ok) {
    console.error(`[hy-items-ui] 건수 조회 실패 (${res.status})`);
    process.exit(1);
  }
  return (await res.json()).length;
}
const expected = await countBetween(from, to);
const expectedNext = await countBetween(to, new Date(to.getTime() + 7 * DAY));

// 비밀번호를 새로 정해 로그인한다. 값은 이 프로세스에만 있다
const password = randomBytes(18).toString('base64url');
const put = await call(`/auth/v1/admin/users/${userId}`, {
  method: 'PUT',
  body: JSON.stringify({ password }),
});
const email = (await put.json()).email;
const login = await fetch(`${b.url}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey: b.anon, 'content-type': 'application/json' },
  body: JSON.stringify({ email, password }),
  signal: AbortSignal.timeout(30_000),
});
const token = (await login.json()).access_token;
if (!put.ok || !login.ok || !token) {
  console.error('[hy-items-ui] 로그인 실패');
  process.exit(1);
}

mkdirSync(QA, { recursive: true });
rmSync(join(QA, 'e2e-E2E_RealItems.xcresult'), { recursive: true, force: true });
const env = {
  PATH: process.env.PATH ?? '',
  HOME: process.env.HOME ?? '',
  TMPDIR: process.env.TMPDIR ?? '/tmp',
  LANG: 'en_US.UTF-8',
  TEST_RUNNER_QA_SUPABASE_URL: b.url,
  TEST_RUNNER_QA_ANON_KEY: b.anon,
  TEST_RUNNER_QA_TOKEN: token,
  TEST_RUNNER_QA_EXPECT_COUNT: String(expected),
  TEST_RUNNER_QA_EXPECT_NEXT: String(expectedNext),
};
const r = spawnSync(
  'xcodebuild',
  [
    'test',
    '-project',
    join(ROOT, 'apps/app/qa-uitests/QAUITests.xcodeproj'),
    '-scheme',
    'QAUITests',
    '-destination',
    `platform=iOS Simulator,id=${UDID}`,
    '-derivedDataPath',
    join(QA, 'dd'),
    '-resultBundlePath',
    join(QA, 'e2e-E2E_RealItems.xcresult'),
    'CODE_SIGNING_ALLOWED=NO',
    '-only-testing:QAUITests/E2E_RealItems',
  ],
  { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60_000 },
);
const out = `${r.stdout}${r.stderr}`;
const verdict = /Test case '-\[QAUITests\.E2E_RealItems \w+\]' (passed|failed|skipped)/i.exec(out);
const step = /STEP=([^\n]*)/.exec(out)?.[1]?.trim();
console.log(
  JSON.stringify({
    expectedThisWeek: expected,
    expectedNextWeek: expectedNext,
    result: verdict?.[1] ?? 'unknown',
    ...(step ? { step } : {}),
  }),
);
process.exit(verdict?.[1]?.toLowerCase() === 'passed' ? 0 : 1);
