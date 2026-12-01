// done.mjs를 임시 저장소에 복사해 돌린다. 하위 레인 두 개의 done이 동시에 와도 커밋이 서로의 파일을 쓸어 담지 않는지 본다.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatBacklog } from '../new-card.mjs';

const HERE = fileURLToPath(new URL('..', import.meta.url));
const card = (id, paths, verify) => ({ id, title: id, milestone: 'T', lane: 'server', deps: [], model: 'sonnet', effort: 'low', risk: 'normal', paths, docs: [], acceptance: ['x'], verify });

function repo(claims) {
  const root = mkdtempSync(join(tmpdir(), 'labre-done-'));
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
  for (const d of ['harness', 'services/worker/src', 'services/mailer/src']) mkdirSync(join(root, d), { recursive: true });
  for (const f of ['done.mjs', 'scope.mjs', 'lock.mjs', 'timing.mjs', 'dash.mjs']) copyFileSync(join(HERE, f), join(root, 'harness', f));
  writeFileSync(join(root, 'services/worker/package.json'), '{"name":"@labre/worker"}');
  writeFileSync(join(root, 'services/mailer/package.json'), '{"name":"@labre/mailer"}');
  writeFileSync(join(root, 'services/worker/src/a.ts'), '1');
  writeFileSync(join(root, 'services/mailer/src/b.ts'), '1');
  writeFileSync(join(root, '.gitignore'), 'harness/.locks/\nharness/timing.jsonl\nharness/claims.json\n');
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog([card('W-1', ['services/worker/src/**'], '@labre/worker'), card('I-1', ['services/mailer/src/**'], '@labre/mailer')]));
  writeFileSync(join(root, 'harness/state.json'), '{}\n');
  git('init', '-q');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'init');
  if (claims) writeFileSync(join(root, 'harness/claims.json'), JSON.stringify(claims));
  writeFileSync(join(root, 'services/worker/src/a.ts'), '2');
  writeFileSync(join(root, 'services/mailer/src/b.ts'), '2');
  return { root, git };
}

const done = (root, id) => new Promise((ok, fail) => {
  const p = spawn(process.execPath, [join(root, 'harness/done.mjs'), id, 'pass', `${id} 끝`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  p.on('exit', (c) => (c === 0 ? ok(out) : fail(new Error(out))));
});
const filesOf = (git, grep) => git('log', '--format=', '--name-only', `--grep=^${grep}:`).split('\n').filter(Boolean).sort();

test('처리량 하위 레인: 동시에 끝난 두 슬라이스가 각자 자기 패키지만 커밋한다', async () => {
  const at = new Date().toISOString();
  const { root, git } = repo({
    'W-1': { lane: 'server', group: 'server.1', dirs: ['services/worker'], round: 1, at },
    'I-1': { lane: 'server', group: 'server.2', dirs: ['services/mailer'], round: 1, at },
  });
  await Promise.all([done(root, 'W-1'), done(root, 'I-1')]);
  const w = filesOf(git, 'W-1');
  const i = filesOf(git, 'I-1');
  // 먼저 커밋한 쪽은 자기 파일만, 나중 쪽도 자기 파일만(상태 파일은 둘 다)
  assert.ok(w.includes('services/worker/src/a.ts') && !w.includes('services/mailer/src/b.ts'), w.join());
  assert.ok(i.includes('services/mailer/src/b.ts') && !i.includes('services/worker/src/a.ts'), i.join());
  const state = JSON.parse(readFileSync(join(root, 'harness/state.json'), 'utf8'));
  assert.deepEqual(Object.keys(state).sort(), ['I-1', 'W-1']); // 동시 작성에도 둘 다 남는다
  assert.equal(readFileSync(join(root, 'harness/progress.md'), 'utf8').trim().split('\n').length, 2);
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'harness/claims.json'), 'utf8')), {});
  assert.equal(git('status', '--porcelain'), '');
});

test('normal(claim 없음): 예전처럼 레인 패키지의 바뀐 파일을 함께 커밋한다', async () => {
  const { root, git } = repo(null);
  await done(root, 'W-1');
  assert.deepEqual(filesOf(git, 'W-1').filter((f) => f.startsWith('services/')), ['services/mailer/src/b.ts', 'services/worker/src/a.ts']);
});

const run = (root, id) => spawnSync(process.execPath, [join(root, 'harness/done.mjs'), id, 'pass', `${id} 끝`], { cwd: root, encoding: 'utf8' });

test('R-011: risk normal은 paths glob이 덮어도 보안 경계 수정을 거부한다', () => {
  const { root, git } = repo(null);
  mkdirSync(join(root, 'services/worker/src/agent'), { recursive: true });
  writeFileSync(join(root, 'services/worker/src/agent/loop.ts'), 'x');
  const out = run(root, 'W-1');
  assert.equal(out.status, 1);
  assert.match(out.stderr, /보안 경계를 고쳤다[\s\S]*agent\/loop\.ts/);
  assert.equal(filesOf(git, 'W-1').length, 0);
});

test('R-011: risk high pass는 보안 리뷰 필수를 알리고 review_required를 남긴다', () => {
  const { root } = repo(null);
  const list = JSON.parse(readFileSync(join(root, 'harness/backlog.json'), 'utf8')).map((s) => (s.id === 'W-1' ? { ...s, risk: 'high' } : s));
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog(list));
  const out = run(root, 'W-1');
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /보안 리뷰 필수/);
  const phases = readFileSync(join(root, 'harness/timing.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((e) => e.id === 'W-1').map((e) => e.phase);
  assert.deepEqual(phases, ['done', 'review_required']);
});
