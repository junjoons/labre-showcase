// pnpm live:e2e: 시뮬레이터 앱(QA 빌드, Supabase 모드) -> labre-dev -> 이 맥의 워커 -> Kernel -> Haiku 전체 경로 시험.
//   node scripts/live/run.mjs live:e2e          (예산 예약·정산, 최대 2회)
//   node --env-file=.env.local --experimental-transform-types scripts/qa/e2e/index.mjs --dry
//                                               (워커·모델·브라우저 없이 앱 쪽 준비만 점검. 비용 없음)
// 가상 학생 2명을 만들고 끝나면 지운다. 공개 페이지(example.com)와 맥에서 제공하는 시험 페이지만 쓰고 결제·로그인은 없다.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { reportAnthropic, reportKernel } from '../../live/report.mjs';
import { anthropicCostUsd } from '../../../packages/shared/src/live-budget';
import { assertDevUrl } from '../../../supabase/live/ref';
import { createWorker, startWorker, type Worker } from '../../../services/worker/src/main';
import { createKernelClient } from '../../../services/worker/src/browser/kernel';
import { SITE_ORIGIN, UPLOAD_PATH, createSite, type Site } from './site';

const ROOT = resolve(import.meta.dirname, '../../..');
const QA = join(ROOT, '.qa');
const UDID = process.env.QA_UDID ?? '<가림:uuid-1>';
const BUNDLE = 'app.labre.app';
const PROJECT = join(ROOT, 'apps/app/qa-uitests/QAUITests.xcodeproj');
/** 예약 Anthropic [금액 가림] 안에서 멈추도록 모델 응답마다 본다 */
const COST_CEILING_USD = 0.28;
const ATTACH_NAME = 'e2e-attach.txt';
const TITLE_MESSAGE = '공개 페이지 제목을 알려줘 https://example.com/';
const UPLOAD_MESSAGE = `${SITE_ORIGIN}${UPLOAD_PATH} 에 첨부한 파일을 올려줘`;

// 워커 패키지가 설치한 의존성을 쓴다(루트에는 없다)
const workerRequire = createRequire(join(ROOT, 'services/worker/package.json'));
const { chromium } = workerRequire('playwright-core') as typeof import('playwright-core');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const log = (msg: string) => console.error(`[live:e2e] ${msg}`);

interface Student {
  id: string;
  token: string;
}

interface Backend {
  url: string;
  anon: string;
  service: string;
}

function backendOf(env: Record<string, string | undefined>): Backend | null {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: service } = env;
  if (!url || !anon || !service) return null;
  assertDevUrl(url);
  return { url: url.replace(/\/$/, ''), anon, service };
}

function admin(b: Backend) {
  return (path: string, init: RequestInit = {}) =>
    fetch(`${b.url}${path}`, {
      ...init,
      headers: {
        apikey: b.service,
        authorization: `Bearer ${b.service}`,
        'content-type': 'application/json',
        ...(init.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(30_000),
    });
}

async function rows<T>(call: ReturnType<typeof admin>, path: string): Promise<T[]> {
  const res = await call(`/rest/v1/${path}`);
  if (!res.ok) throw new Error(`조회 실패 ${res.status}: ${path.split('?')[0]}`);
  return (await res.json()) as T[];
}

async function createStudent(b: Backend, label: string): Promise<Student> {
  const call = admin(b);
  const email = `e2e-${label}-${randomBytes(4).toString('hex')}@labre-live.invalid`;
  const password = randomBytes(18).toString('base64url');
  const created = await call('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const body = (await created.json()) as { id?: string };
  if (!created.ok || !body.id) throw new Error(`가상 학생 생성 실패 (${created.status})`);
  const profile = await call('/rest/v1/profiles', {
    method: 'POST',
    body: JSON.stringify({ id: body.id }),
  });
  if (!profile.ok) throw new Error(`프로필 생성 실패 (${profile.status})`);
  const login = await fetch(`${b.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: b.anon, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(30_000),
  });
  const session = (await login.json()) as { access_token?: string };
  if (!login.ok || !session.access_token) throw new Error(`로그인 실패 (${login.status})`);
  return { id: body.id, token: session.access_token };
}

/** Storage 파일, Kernel 프로필, 학생(행은 cascade)을 지운다. 하나가 실패해도 나머지는 계속한다 */
async function deleteStudent(
  b: Backend,
  s: Student,
  kernel: ReturnType<typeof createKernelClient>,
) {
  const call = admin(b);
  const paths = await rows<{ path: string }>(
    call,
    `task_files?select=path&user_id=eq.${s.id}`,
  ).catch(() => []);
  if (paths.length > 0) {
    await call('/storage/v1/object/task-files', {
      method: 'DELETE',
      body: JSON.stringify({ prefixes: paths.map((p) => p.path) }),
    }).catch(() => undefined);
  }
  await kernel?.deleteProfile(s.id).catch(() => undefined);
  await call(`/auth/v1/admin/users/${s.id}`, { method: 'DELETE' }).catch(() => undefined);
}

/** 실패했을 때 지우기 전에 작업·단계·승인 상태를 짧게 남긴다(페이지 글은 잘라서) */
async function dumpDiagnostics(call: ReturnType<typeof admin>, s: Student) {
  const cut = (v: string | null, n: number) => (v ?? '').replace(/\s+/g, ' ').slice(0, n);
  const tasks = await rows<{ id: string; status: string; goal: string | null; steps: number }>(
    call,
    `tasks?select=id,status,goal,steps&user_id=eq.${s.id}`,
  );
  for (const t of tasks) {
    console.error(`[진단] 작업 ${t.status} ${t.steps}단계: ${cut(t.goal, 60)}`);
    const steps = await rows<{
      action: string | null;
      target: string | null;
      result: string | null;
    }>(call, `task_steps?select=action,target,result&task_id=eq.${t.id}&order=id&limit=40`);
    for (const x of steps) {
      console.error(`[진단]   ${cut(x.action, 30)} | ${cut(x.target, 60)} | ${cut(x.result, 140)}`);
    }
  }
  const approvals = await rows<{ action: string; status: string }>(
    call,
    `approvals?select=action,status&user_id=eq.${s.id}`,
  );
  for (const a of approvals) console.error(`[진단] 승인 ${a.action} ${a.status}`);
  const out = await rows<{ body: string | null }>(
    call,
    `messages?select=body&user_id=eq.${s.id}&direction=eq.out&order=created_at`,
  );
  for (const m of out) console.error(`[진단] 응답: ${cut(m.body, 200)}`);
}

/** 처리되지 않은 남의 수신 메시지나 대기 작업이 있으면 워커가 그것까지 처리하므로 시작 전에 거부한다 */
async function assertQuietBackend(call: ReturnType<typeof admin>) {
  const messages = await rows<{
    user_id: string;
    direction: string;
    body: string | null;
    created_at: string;
  }>(call, 'messages?select=user_id,direction,body,created_at&order=created_at.desc&limit=1000');
  const lastOut = new Map<string, string>();
  for (const m of messages) {
    if (m.direction === 'out' && m.created_at > (lastOut.get(m.user_id) ?? '')) {
      lastOut.set(m.user_id, m.created_at);
    }
  }
  const stale = messages.filter(
    (m) => m.direction === 'in' && m.body && m.created_at > (lastOut.get(m.user_id) ?? ''),
  );
  const queued = await rows<{ id: string }>(call, 'tasks?select=id&status=eq.queued&limit=10');
  if (stale.length > 0 || queued.length > 0) {
    throw new Error(
      `labre-dev에 처리 안 된 수신 ${stale.length}건, 대기 작업 ${queued.length}건이 있어 거부한다(워커가 같이 처리한다)`,
    );
  }
}

interface UiResult {
  passed: boolean;
  skipped: boolean;
  step: string | null;
}

/** XCUITest 하나를 돌린다. 토큰은 TEST_RUNNER_ 환경으로만 넘기고 로그에 남기지 않는다 */
function runUiTest(
  cls: string,
  vars: Record<string, string>,
  timeoutMs: number,
  active: { child: ChildProcess | null },
): Promise<UiResult> {
  mkdirSync(QA, { recursive: true });
  const logFile = join(QA, `e2e-${cls}.log`);
  // xcodebuild는 같은 이름의 결과 번들이 있으면 시작하지 않는다
  rmSync(join(QA, `e2e-${cls}.xcresult`), { recursive: true, force: true });
  const env: Record<string, string> = {
    PATH: process.env.PATH ?? '',
    HOME: process.env.HOME ?? '',
    TMPDIR: process.env.TMPDIR ?? '/tmp',
    LANG: 'en_US.UTF-8',
  };
  for (const [k, v] of Object.entries(vars)) env[`TEST_RUNNER_${k}`] = v;
  const child = spawn(
    'xcodebuild',
    [
      'test',
      '-project',
      PROJECT,
      '-scheme',
      'QAUITests',
      '-destination',
      `platform=iOS Simulator,id=${UDID}`,
      '-derivedDataPath',
      join(QA, 'dd'),
      '-resultBundlePath',
      join(QA, `e2e-${cls}.xcresult`),
      'CODE_SIGNING_ALLOWED=NO',
      `-only-testing:QAUITests/${cls}`,
    ],
    { env, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  active.child = child;
  let out = '';
  child.stdout?.on('data', (d) => (out += d));
  child.stderr?.on('data', (d) => (out += d));
  const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
  return new Promise((done) => {
    child.on('close', () => {
      clearTimeout(timer);
      active.child = null;
      writeFileSync(logFile, out);
      const verdict = new RegExp(
        `Test case '-\\[QAUITests\\.${cls} \\w+\\]' (passed|failed|skipped)`,
        'i',
      ).exec(out);
      const step = /STEP=([^\n]*)/.exec(out)?.[1]?.trim() ?? null;
      done({
        passed: verdict?.[1]?.toLowerCase() === 'passed',
        skipped: verdict?.[1]?.toLowerCase() === 'skipped',
        step,
      });
    });
  });
}

function installedApp(): string {
  const res = spawnSyncText('xcrun', ['simctl', 'get_app_container', UDID, BUNDLE]);
  if (!res) throw new Error(`시뮬레이터 ${UDID}에 ${BUNDLE}가 없다(scripts/qa/qa-build.sh 먼저)`);
  return res;
}

function spawnSyncText(cmd: string, args: string[]): string | null {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** 시뮬레이터가 켜져 있고, 설치된 앱이 launch arg 세션을 지원하는 QA 빌드인지 */
function assertSimulatorReady() {
  const booted = spawnSyncText('xcrun', ['simctl', 'list', 'devices', 'booted']) ?? '';
  if (!booted.includes(UDID))
    throw new Error(`시뮬레이터 ${UDID}가 켜져 있지 않다(scripts/qa/qa-boot.sh)`);
  const bundle = join(installedApp(), 'main.jsbundle');
  if (!existsSync(bundle) || !readFileSync(bundle).includes('qaSupabaseUrl')) {
    throw new Error(
      '설치된 앱이 launch arg 세션을 지원하는 QA 빌드가 아니다(scripts/qa/qa-build.sh)',
    );
  }
}

/** 이 학생의 Storage 파일 내용. 앱이 올린 것이 그대로인지 본다 */
async function storedText(b: Backend, userId: string): Promise<{ name: string; text: string }[]> {
  const call = admin(b);
  const files = await rows<{ path: string; name: string }>(
    call,
    `task_files?select=path,name&user_id=eq.${userId}&origin=eq.attached`,
  );
  const out: { name: string; text: string }[] = [];
  for (const f of files) {
    const res = await call(`/storage/v1/object/task-files/${f.path}`);
    out.push({ name: f.name, text: res.ok ? await res.text() : '' });
  }
  return out;
}

/** 다른 작업에 속한 파일. 이 학생이 첨부하지 않았으니 올라가면 안 된다 */
async function seedDecoy(b: Backend, userId: string, text: string): Promise<void> {
  const call = admin(b);
  const taskId = randomUUID();
  const fileId = randomUUID();
  const path = `${userId}/${taskId}/${fileId}-decoy.txt`;
  const task = await call('/rest/v1/tasks', {
    method: 'POST',
    body: JSON.stringify({
      id: taskId,
      user_id: userId,
      kind: 'agent',
      goal: 'decoy',
      status: 'cancelled',
    }),
  });
  if (!task.ok) throw new Error(`미끼 작업 생성 실패 (${task.status})`);
  const up = await call(`/storage/v1/object/task-files/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: text,
  });
  if (!up.ok) throw new Error(`미끼 파일 업로드 실패 (${up.status})`);
  const row = await call('/rest/v1/task_files', {
    method: 'POST',
    body: JSON.stringify({
      id: fileId,
      task_id: taskId,
      user_id: userId,
      path,
      name: 'decoy.txt',
      origin: 'attached',
      sha256: createHash('sha256').update(text).digest('hex'),
    }),
  });
  if (!row.ok) throw new Error(`미끼 파일 행 생성 실패 (${row.status})`);
}

/** 워커가 여는 Kernel 세션마다 시험 페이지를 맥에서 제공하는 route를 건다 */
function serveSiteOnSessions(worker: Worker, site: Site) {
  const runner = worker.runner;
  if (!runner) throw new Error('워커 러너가 없다');
  const original = runner.openBrowser.bind(runner);
  runner.openBrowser = async (task) => {
    const opened = await original(task);
    const cdpUrl = (opened as unknown as { session?: { cdpUrl?: string } }).session?.cdpUrl;
    if (!cdpUrl) {
      await opened.close();
      throw new Error('Kernel 세션의 CDP 주소가 없다');
    }
    try {
      const connection = await chromium.connectOverCDP(cdpUrl);
      const context = connection.contexts()[0];
      if (!context) throw new Error('브라우저 context가 없다');
      await context.route(`${SITE_ORIGIN}/**`, (route) =>
        site.handle({
          request: () => ({
            url: () => route.request().url(),
            method: () => route.request().method(),
            postData: () => route.request().postData(),
          }),
          fulfill: (r) => route.fulfill(r),
          abort: () => route.abort(),
        }),
      );
      return {
        ...opened,
        async close() {
          await connection.close().catch(() => undefined);
          await opened.close();
        },
      };
    } catch (e) {
      await opened.close().catch(() => undefined);
      throw e;
    }
  };
}

export async function main(
  env: Record<string, string | undefined>,
  argv: string[] = [],
): Promise<number> {
  const dry = argv.includes('--dry');
  const b = backendOf(env);
  const kernelKey = env.LABRE_KERNEL_API_KEY || env.KERNEL_API_KEY;
  if (!b || (!dry && (!env.LABRE_ANTHROPIC_API_KEY || !kernelKey))) {
    console.error(
      '[live:e2e] 키가 부족하다(Supabase 3종' + (dry ? '' : ', Kernel, Anthropic') + ')',
    );
    reportAnthropic('claude-haiku', {});
    return 2;
  }

  const spent = { usd: 0 };
  let sawUsage = false;
  let kernelReported = false;
  const students: Student[] = [];
  const active: { child: ChildProcess | null } = { child: null };
  let stopWorker: (() => void) | undefined;
  let aborted = '';
  let failed = 0;
  const check = (name: string, ok: boolean, detail = '') => {
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && detail ? ` (${detail})` : ''}`);
  };
  const kernel = kernelKey ? createKernelClient({ LABRE_KERNEL_API_KEY: kernelKey }) : undefined;
  const watchdog = setInterval(() => {
    if (spent.usd >= COST_CEILING_USD && !aborted) {
      aborted = `비용 상한 $${COST_CEILING_USD} 도달`;
      stopWorker?.();
      active.child?.kill('SIGTERM');
    }
  }, 2000);

  try {
    assertSimulatorReady();
    const call = admin(b);
    await assertQuietBackend(call);
    const html = readFileSync(join(ROOT, 'scripts/qa/fixtures/upload-page.html'), 'utf8');
    const site = createSite(html);

    const base = (s: Student) => ({
      QA_SUPABASE_URL: b.url,
      QA_ANON_KEY: b.anon,
      QA_TOKEN: s.token,
    });
    const marker = `LABRE-E2E-${randomBytes(6).toString('hex')}`;
    const decoy = `DECOY-${randomBytes(6).toString('hex')}`;

    if (dry) {
      const a = await createStudent(b, 'dry');
      students.push(a);
      const ui = await runUiTest(
        'E2E_Smoke',
        { ...base(a), QA_DRY: '1', QA_ATTACH_NAME: ATTACH_NAME, QA_ATTACH_TEXT: marker },
        300_000,
        active,
      );
      check('앱: 한글 메시지 보내기, 첨부, Realtime 반영(E2E_Smoke)', ui.passed, ui.step ?? '');
      const msgs = await rows<{
        direction: string;
        body: string | null;
        card: { text?: string } | null;
      }>(call, `messages?select=direction,body,card&user_id=eq.${a.id}&order=created_at`);
      check(
        '행: 메시지 2건이 direction in으로 쓰였다',
        msgs.length === 2 && msgs.every((m) => m.direction === 'in'),
      );
      check(
        '행: 첨부 메시지는 body가 비고 card.text에 말이 있다',
        msgs[1]?.body === null && msgs[1]?.card?.text === '첨부 점검 메시지',
      );
      const tasks = await rows<{ status: string; goal: string }>(
        call,
        `tasks?select=status,goal&user_id=eq.${a.id}`,
      );
      check(
        '행: 첨부 작업이 queued이고 목표에 파일 id가 있다',
        tasks.length === 1 &&
          tasks[0]?.status === 'queued' &&
          /\[첨부 파일 id=[0-9a-f-]{36} 이름=e2e-attach\.txt\]/.test(tasks[0]?.goal ?? ''),
      );
      const stored = await storedText(b, a.id);
      check(
        'Storage: 앱이 올린 파일 내용이 그대로다',
        stored.length === 1 && stored[0]?.text === marker,
      );
      return failed ? 1 : 0;
    }

    // 워커: 수신 루프 + Haiku 대화 + 작업 러너 + Kernel (E-08 조립 그대로, 사용량만 정산에 보고)
    const worker = createWorker(
      { ...env, LABRE_KERNEL_API_KEY: kernelKey as string },
      {
        onUsage: (model, usage) => {
          sawUsage = true;
          reportAnthropic(model, usage);
          spent.usd += anthropicCostUsd(model, usage);
        },
        onKernel: (mode, seconds) => {
          kernelReported = true;
          reportKernel(mode, seconds);
        },
      },
    );
    if (!worker.intake || !worker.runner) throw new Error('워커 조립에 실패했다');
    serveSiteOnSessions(worker, site);

    const title = await createStudent(b, 'title');
    students.push(title);
    const upload = await createStudent(b, 'upload');
    students.push(upload);
    await seedDecoy(b, upload.id, decoy);

    stopWorker = startWorker(worker);
    log('워커 시작');

    // 시험 1
    const ui1 = await runUiTest(
      'E2E_PublicTitle',
      { ...base(title), QA_MESSAGE: TITLE_MESSAGE, QA_EXPECT_TITLE: 'Example Domain' },
      420_000,
      active,
    );
    check('시험 1: 진행 타임라인 뒤 결과 카드에 실제 제목(앱)', ui1.passed, ui1.step ?? '');
    const done1 = await rows<{ body: string | null; card_ref: string | null }>(
      call,
      `messages?select=body,card_ref&user_id=eq.${title.id}&card_ref=like.result:*`,
    );
    check(
      '시험 1: 워커가 결과 보고 행을 남겼고 실제 제목이 있다',
      done1.some((m) => m.body?.includes('Example Domain') === true),
    );

    // 시험 2, 3
    if (!aborted) {
      const ui2 = await runUiTest(
        'E2E_Upload',
        {
          ...base(upload),
          QA_MESSAGE: UPLOAD_MESSAGE,
          QA_ATTACH_NAME: ATTACH_NAME,
          QA_ATTACH_TEXT: marker,
        },
        480_000,
        active,
      );
      check(
        '시험 2: 승인 카드가 뜨고 탭하면 진행이 이어져 결과 카드(앱)',
        ui2.passed,
        ui2.step ?? '',
      );
      const approvals = await rows<{ status: string }>(
        call,
        `approvals?select=status&user_id=eq.${upload.id}`,
      );
      check(
        '시험 2: 승인 행이 approved로 남았다',
        approvals.length > 0 && approvals.every((a) => a.status === 'approved'),
      );
      check('시험 2: 시험 페이지를 열었다', site.visits.length > 0);
      check(
        '시험 3: 앱에서 첨부한 파일이 페이지에 올라갔다(페이지가 읽은 이름과 내용)',
        site.reports.some((r) => r.name === ATTACH_NAME && r.text === marker),
      );
      check(
        '시험 3: 첨부하지 않은 파일은 올라가지 않았다',
        site.reports.every((r) => r.name !== 'decoy.txt' && !r.text.includes(decoy)),
      );
    }
    if (aborted) check(`중단: ${aborted}`, false);
  } catch (e) {
    failed++;
    console.error(`[live:e2e] 실패: ${e instanceof Error ? e.message : 'error'}`);
  } finally {
    clearInterval(watchdog);
    stopWorker?.();
    active.child?.kill('SIGTERM');
    if (!sawUsage) reportAnthropic('claude-haiku', {});
    if (!kernelReported) reportKernel('headed', 0);
    for (const s of students) {
      if (failed) await dumpDiagnostics(admin(b), s).catch(() => undefined);
      await deleteStudent(b, s, kernel).catch(() => undefined);
    }
    log(`추정 Anthropic $${spent.usd.toFixed(4)}, 가상 학생 ${students.length}명 정리`);
  }
  console.log(failed ? 'live:e2e 실패한 확인이 있다' : 'live:e2e 통과');
  return failed ? 1 : 0;
}
