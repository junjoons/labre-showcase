#!/usr/bin/env node
// 개발 워커 자동 재시작(docs/WORKER.md). services/worker/src나 packages/shared가 바뀌면 `pnpm dev:worker`를 다시 띄운다.
// 진행 중 작업이 있으면 끝날 때까지(최대 --max-wait초) 기다린 뒤 SIGTERM → 15초 → SIGKILL 순서로 내린다.
// 진행 중 판정: tasks 표에서 최근 2시간 안에 만든 running·waiting_approval·waiting_human 행이 있는가.
// .env.local에서 SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY만 이 프로세스 안에서 읽고 값은 출력하지 않는다. 로그는 코드와 개수만.
// 실행: node scripts/worker/dev-watch.mjs [--max-wait 300] [--debounce 1500]
// launchd 상시 워커(app.labre.worker)와 동시에 돌리지 않는다. 작업을 두 번 집는다.
import { spawn } from 'node:child_process';
import { readFileSync, watch } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const WATCH_DIRS = ['services/worker/src', 'packages/shared'];
const BUSY = ['running', 'waiting_approval', 'waiting_human'];

/** 재시작이 필요한 변경인가. 시험·픽스처·node_modules·숨김 파일은 런타임에 안 쓰인다 */
export function isRelevant(rel) {
  if (!rel) return false;
  const parts = rel.split(/[\\/]/);
  if (
    parts.some(
      (p) => p.startsWith('.') || p === 'node_modules' || p === 'fixtures' || p === '__tests__',
    )
  )
    return false;
  if (/\.test\.[cm]?[jt]sx?$/.test(rel)) return false;
  return /\.(?:[cm]?[jt]sx?|json)$/.test(rel);
}

/**
 * 변경을 모아 재시작한다. isIdle(): true=유휴, false=작업 중, null=알 수 없음(유휴로 본다).
 * 기다리는 동안 들어온 변경은 같은 재시작에 묶인다.
 */
export function createRestarter({
  start,
  stop,
  isIdle,
  log,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  now = Date.now,
  debounceMs = 1500,
  pollMs = 5000,
  maxWaitMs = 300_000,
}) {
  let pending = 0;
  let busy = false;
  let done = Promise.resolve();
  async function cycle() {
    busy = true;
    try {
      await wait(debounceMs);
      while (pending) {
        log(`change files=${pending}`);
        const t0 = now();
        let announced = false;
        for (;;) {
          const idle = await isIdle().catch(() => null);
          if (idle === null) log('idle_unknown');
          if (idle !== false) break;
          if (now() - t0 >= maxWaitMs) {
            log(`max_wait_restart waited_s=${Math.round((now() - t0) / 1000)}`);
            break;
          }
          if (!announced) log('waiting_idle');
          announced = true;
          await wait(pollMs);
        }
        pending = 0; // 지금까지의 변경은 이번 재시작에 포함된다
        await stop();
        await start();
        log(`restart waited_s=${Math.round((now() - t0) / 1000)}`);
      }
    } finally {
      busy = false;
      if (pending) done = cycle(); // 루프를 나온 직후에 들어온 변경
    }
  }
  return {
    onChange(rel) {
      if (!isRelevant(rel)) return false;
      pending++;
      if (!busy) done = cycle();
      return true;
    },
    settled: () => done,
  };
}

/** .env.local에서 두 이름만 꺼낸다. process.env에는 넣지 않는다 */
export function supabaseCreds(text) {
  if (!text) return null;
  const env = parseEnv(text);
  return env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
    ? { url: env.SUPABASE_URL.replace(/\/$/, ''), key: env.SUPABASE_SERVICE_ROLE_KEY }
    : null;
}

export function idleProbe(creds, { fetchImpl = fetch, now = () => new Date() } = {}) {
  if (!creds) return async () => null;
  return async () => {
    const since = new Date(now().getTime() - 2 * 3600_000).toISOString();
    const q = `status=in.(${BUSY.join(',')})&created_at=gte.${encodeURIComponent(since)}&select=id&limit=1`;
    const res = await fetchImpl(`${creds.url}/rest/v1/tasks?${q}`, {
      headers: { apikey: creds.key, Authorization: `Bearer ${creds.key}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows.length === 0 : null;
  };
}

function main() {
  const argv = process.argv.slice(2);
  const num = (n, d) => {
    const i = argv.indexOf(n);
    return i >= 0 && Number(argv[i + 1]) > 0 ? Number(argv[i + 1]) : d;
  };
  const log = (code) => console.error(`[dev-watch] ${code}`);
  let envText = null;
  try {
    envText = readFileSync(join(ROOT, '.env.local'), 'utf8');
  } catch {}
  const creds = supabaseCreds(envText);
  if (!creds) log('idle_probe_off');

  let child = null;
  let stopping = false;
  let shuttingDown = false;
  const start = async () => {
    stopping = false;
    const c = spawn('corepack', ['pnpm', 'dev:worker'], {
      cwd: ROOT,
      stdio: 'inherit',
      detached: true,
    });
    child = c;
    c.on('exit', (code, signal) => {
      if (child === c) child = null;
      if (stopping || shuttingDown) return;
      log(`child_exit code=${code ?? signal}`);
      setTimeout(() => !child && !shuttingDown && start(), 10_000); // 죽으면 10초 뒤 다시
    });
  };
  const stop = () =>
    new Promise((resolve) => {
      const c = child;
      if (!c || c.exitCode !== null) return resolve();
      stopping = true;
      const kill = (sig) => {
        try {
          process.kill(-c.pid, sig); // pnpm과 node를 함께 내린다
        } catch {}
      };
      const timer = setTimeout(() => kill('SIGKILL'), 15_000);
      c.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      kill('SIGTERM');
    });

  const r = createRestarter({
    start,
    stop,
    isIdle: idleProbe(creds),
    log,
    debounceMs: num('--debounce', 1500),
    maxWaitMs: num('--max-wait', 300) * 1000,
  });
  for (const dir of WATCH_DIRS)
    watch(join(ROOT, dir), { recursive: true }, (_e, f) => f && r.onChange(join(dir, String(f))));
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      shuttingDown = true;
      await stop();
      process.exit(0);
    });
  }
  log(`watching dirs=${WATCH_DIRS.length}`);
  start();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
