import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRestarter, idleProbe, isRelevant, supabaseCreds } from '../../scripts/worker/dev-watch.mjs';

test('런타임 소스 변경만 재시작 대상이다', () => {
  assert.equal(isRelevant('services/worker/src/runner/runner.ts'), true);
  assert.equal(isRelevant('packages/shared/src/policy.ts'), true);
  assert.equal(isRelevant('packages/shared/package.json'), true);
  assert.equal(isRelevant('services/worker/src/runner/runner.test.ts'), false);
  assert.equal(isRelevant('packages/shared/node_modules/x/index.js'), false);
  assert.equal(isRelevant('services/worker/src/.DS_Store'), false);
  assert.equal(isRelevant('services/worker/src/skills/fixtures/a.json'), false);
  assert.equal(isRelevant('packages/shared/README.md'), false);
});

function harness(idleSeq) {
  const log = [];
  let t = 0;
  const seq = [...idleSeq];
  const r = createRestarter({
    start: async () => log.push('start'),
    stop: async () => log.push('stop'),
    isIdle: async () => (seq.length ? seq.shift() : true),
    log: (c) => log.push(c),
    wait: async (ms) => { t += ms; },
    now: () => t,
    debounceMs: 1000,
    pollMs: 5000,
    maxWaitMs: 20_000,
  });
  return { r, log };
}

test('변경 묶음은 재시작 한 번이고, 작업 중이면 유휴가 될 때까지 기다린다', async () => {
  const { r, log } = harness([false, false, true]);
  r.onChange('services/worker/src/a.ts');
  r.onChange('services/worker/src/b.ts');
  r.onChange('services/worker/src/a.test.ts'); // 무시
  await r.settled();
  assert.deepEqual(log, ['change files=2', 'waiting_idle', 'stop', 'start', 'restart waited_s=10']);
});

test('최대 대기를 넘기면 강제로 재시작한다', async () => {
  const { r, log } = harness(Array(100).fill(false));
  r.onChange('packages/shared/src/x.ts');
  await r.settled();
  assert.ok(log.includes('max_wait_restart waited_s=20'), log.join());
  assert.equal(log.filter((x) => x === 'start').length, 1);
});

test('판정 불가(null)면 유휴로 보고 idle_unknown을 남긴다', async () => {
  const { r, log } = harness([null]);
  r.onChange('packages/shared/src/x.ts');
  await r.settled();
  assert.deepEqual(log.slice(0, 2), ['change files=1', 'idle_unknown']);
  assert.ok(log.includes('start'));
});

test('자격 증명은 두 이름만 꺼내고, 탐침은 최근 진행 중 작업이 있으면 false다', async () => {
  assert.equal(supabaseCreds('OTHER=1\n'), null);
  const creds = supabaseCreds('SUPABASE_URL=https://<가림:supabase-주소>/\nSUPABASE_SERVICE_ROLE_KEY=k\nANTHROPIC_API_KEY=nope\n');
  assert.deepEqual(creds, { url: 'https://<가림:supabase-주소>', key: 'k' });
  let url;
  const probe = (rows, ok = true) => idleProbe(creds, { fetchImpl: async (u) => { url = u; return { ok, json: async () => rows }; }, now: () => new Date('2026-11-09T05:00:00Z') });
  assert.equal(await probe([{ id: 1 }])(), false);
  assert.match(url, /status=in\.\(running,waiting_approval,waiting_human\)&created_at=gte\.2026-11-09T03%3A00%3A00\.000Z/);
  assert.equal(await probe([])(), true);
  assert.equal(await probe([], false)(), null);
  assert.equal(await idleProbe(null)(), null);
});
