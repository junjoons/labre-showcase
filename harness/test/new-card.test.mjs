import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readJsonl } from '../lock.mjs';
import { formatBacklog, nextId, registerCard, validateCard } from '../new-card.mjs';

const NEW_CARD = fileURLToPath(new URL('../new-card.mjs', import.meta.url));
const PKGS = new Set(['@labre/app', '@labre/worker']);
const base = (o = {}) => ({
  title: '설정 화면 토글 라벨 고침',
  milestone: 'D',
  lane: 'app',
  deps: [],
  model: 'sonnet',
  effort: 'low',
  risk: 'normal',
  paths: ['apps/app/src/features/settings/**'],
  docs: [],
  acceptance: ['토글 라벨이 상태와 맞는다'],
  verify: '@labre/app',
  ...o,
});
const EXISTING = [
  { ...base(), id: 'D-01' },
  { ...base(), id: 'D-03' },
  { ...base(), id: 'D-02' },
  { ...base({ milestone: 'M1' }), id: 'M1-09' },
];

function repo() {
  const root = mkdtempSync(join(tmpdir(), 'labre-card-'));
  mkdirSync(join(root, 'harness'));
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog(EXISTING));
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'init'], { cwd: root });
  return root;
}

test('다음 id는 개수가 아니라 최댓값 + 1이고 두 자리로 맞춘다', () => {
  assert.equal(nextId(EXISTING, 'D'), 'D-04');
  assert.equal(nextId(EXISTING, 'M1'), 'M1-10');
  assert.equal(nextId(EXISTING, 'H'), 'H-01');
});

test('스키마를 검사한다', () => {
  const ok = validateCard(base(), EXISTING, { packages: PKGS });
  assert.deepEqual(ok.errors, []);
  const bad = validateCard(base({ lane: 'mobile', model: 'gpt', risk: 'low', deps: ['D-99'], paths: ['/etc/x', '../y'], acceptance: [], verify: '@labre/nope', extra: 1, title: 'a\nb' }), EXISTING, { packages: PKGS });
  const text = bad.errors.join('\n');
  for (const word of ['lane', 'model', 'risk', 'D-99', '/etc/x', '../y', 'acceptance', '@labre/nope', 'extra', 'title']) assert.match(text, new RegExp(word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')));
  assert.match(validateCard(base({ id: 'D-02' }), EXISTING, { packages: PKGS }).errors.join(), /이미 있는 id/);
  assert.match(validateCard(base({ docs: ['ARCH#없음'] }), EXISTING, { packages: PKGS, checkDoc: () => { throw new Error('구간 없음'); } }).errors.join(), /구간 없음/);
});

test('보안 경계 paths인데 risk normal이면 경고한다', () => {
  const r = validateCard(base({ paths: ['services/worker/src/agent/loop.ts'], verify: '@labre/worker' }), EXISTING, { packages: PKGS });
  assert.deepEqual(r.errors, []);
  assert.match(r.warnings.join(), /보안 경계/);
});

test('등록은 한 줄 형식을 지키고 커밋하며 card_created를 남긴다', () => {
  const root = repo();
  const r = registerCard(base(), { root, packages: PKGS });
  assert.equal(r.id, 'D-04');
  const text = readFileSync(join(root, 'harness/backlog.json'), 'utf8');
  assert.equal(text, formatBacklog(JSON.parse(text)));
  assert.equal(text.split('\n').length, EXISTING.length + 1 + 3); // [ + 기존과 새 줄 + ] + 끝 줄바꿈
  const log = execFileSync('git', ['log', '-1', '--format=%s'], { cwd: root, encoding: 'utf8' }).trim();
  assert.equal(log, 'D-04 백로그 등록: 설정 화면 토글 라벨 고침');
  assert.equal(execFileSync('git', ['status', '--porcelain', 'harness/backlog.json'], { cwd: root, encoding: 'utf8' }), '');
  const t = readJsonl(join(root, 'harness/timing.jsonl'));
  assert.deepEqual(t.map((e) => [e.id, e.phase]), [['D-04', 'card_created']]);
});

test('검사에 실패하면 아무것도 쓰지 않는다', () => {
  const root = repo();
  const before = readFileSync(join(root, 'harness/backlog.json'), 'utf8');
  assert.throws(() => registerCard(base({ lane: 'x' }), { root, packages: PKGS }), /lane/);
  assert.equal(readFileSync(join(root, 'harness/backlog.json'), 'utf8'), before);
});

test('동시에 등록해도 id가 겹치지 않고 카드가 사라지지 않는다', async () => {
  const root = repo();
  const src = (i) => `import { registerCard } from ${JSON.stringify(NEW_CARD)};
registerCard({ ...${JSON.stringify(base())}, title: 'c${i}' }, { root: ${JSON.stringify(root)}, packages: new Set(['@labre/app']) });`;
  await Promise.all(Array.from({ length: 5 }, (_, i) => new Promise((ok, fail) => {
    const p = spawn(process.execPath, ['--input-type=module', '-e', src(i)], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('exit', (c) => (c === 0 ? ok() : fail(new Error(err))));
  })));
  const all = JSON.parse(readFileSync(join(root, 'harness/backlog.json'), 'utf8'));
  const ids = all.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.filter((x) => /^D-0[4-8]$/.test(x)).sort(), ['D-04', 'D-05', 'D-06', 'D-07', 'D-08']);
  assert.equal(execFileSync('git', ['status', '--porcelain', 'harness/backlog.json'], { cwd: root, encoding: 'utf8' }), '');
});

test('CLI: 검사에 실패하면 종료 코드 1과 이유를 낸다', () => {
  const out = spawnSync(process.execPath, [NEW_CARD, '{"title":"x"}', '--dry-run'], { encoding: 'utf8' });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /lane/);
});
