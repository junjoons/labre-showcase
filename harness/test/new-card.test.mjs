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
  epic: 'ui',
  plain: '설정 화면 스위치 이름 바로잡기',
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

test('R-011: 보안 경계 안을 겨냥한 risk normal 카드는 거부하고 high는 받는다', () => {
  // D-55(agent/loop.ts)와 D-11(012 마이그레이션)이 normal로 등록되어 리뷰 없이 돌았다
  for (const p of ['services/worker/src/agent/loop.ts', 'supabase/migrations/012_ai_consent.sql', 'services/worker/src/intake/intake.ts']) {
    const r = validateCard(base({ paths: [p], verify: '@labre/worker' }), EXISTING, { packages: PKGS });
    assert.match(r.errors.join(), /risk high로만/, p);
    assert.deepEqual(validateCard(base({ paths: [p], verify: '@labre/worker', risk: 'high' }), EXISTING, { packages: PKGS }).errors, []);
  }
});

test('R-011: 보안 경계를 덮는 넓은 glob은 경고만 한다(그 안의 수정은 done이 거부)', () => {
  const r = validateCard(base({ paths: ['apps/app/src/**'] }), EXISTING, { packages: PKGS });
  assert.deepEqual(r.errors, []);
  assert.match(r.warnings.join(), /done이 거부/);
});

test('R-008: acceptance가 레인과 paths 밖 패키지를 말하면 경고한다', () => {
  // D-11: 앱 레인 카드가 packages/shared 템플릿을 요구해 막혔다
  const acceptance = ['동의 문구는 packages/shared 문구 템플릿에 버전을 붙여 넣는다', '앱 apps/app 화면과 /Users/<가림:사용자>/services/y 메모'];
  const r = validateCard(base({ acceptance }), EXISTING, { packages: PKGS });
  assert.deepEqual(r.errors, []);
  assert.match(r.warnings.join(), /packages\/shared/);
  assert.doesNotMatch(r.warnings.join(), /apps\/app|services\/y/);
  const covered = validateCard(base({ acceptance, paths: ['apps/app/src/features/settings/**', 'packages/shared/src/templates/**'] }), EXISTING, { packages: PKGS });
  assert.deepEqual(covered.warnings, []);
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

test('대시보드 필드: epic·plain을 받아 한 줄 형식으로 넣고, 없거나 어긋나면 경고만 한다', () => {
  const { epic, plain, ...bare } = base();
  const none = validateCard(bare, EXISTING, { packages: PKGS });
  assert.deepEqual(none.errors, []);
  assert.match(none.warnings.join('\n'), /epic 없음/);
  assert.match(none.warnings.join('\n'), /plain 없음/);
  const odd = validateCard(base({ epic: 'billing', plain: 'D-12 harness dash 연결을 아주 길게 늘여 쓴 설명 문장으로 사십 자를 넘겨 본다' }), EXISTING, { packages: PKGS });
  assert.deepEqual(odd.errors, []);
  assert.match(odd.warnings.join('\n'), /billing.*큰 일 표/);
  assert.match(odd.warnings.join('\n'), /30자 안팎/);
  assert.match(odd.warnings.join('\n'), /카드 번호나 영문/);
  assert.match(validateCard(base({ epic: 'UI 다듬기' }), EXISTING, { packages: PKGS }).errors.join(), /epic/);
  assert.match(validateCard(base({ plain: 'a\nb' }), EXISTING, { packages: PKGS }).errors.join(), /plain/);
  assert.deepEqual(validateCard(base(), EXISTING, { packages: PKGS }).warnings, []);

  const root = repo();
  const r = registerCard(base({ plain: ' 설정 화면 스위치 이름 바로잡기 ' }), { root, packages: PKGS });
  assert.equal(r.card.epic, 'ui');
  assert.equal(r.card.plain, '설정 화면 스위치 이름 바로잡기');
  assert.deepEqual(Object.keys(r.card).slice(0, 4), ['id', 'title', 'epic', 'plain']);
  const r2 = registerCard(bare, { root, packages: PKGS, commit: false });
  assert.equal('epic' in r2.card || 'plain' in r2.card, false); // 없는 필드를 빈 배열로 채우지 않는다
  const text = readFileSync(join(root, 'harness/backlog.json'), 'utf8');
  assert.equal(text, formatBacklog(JSON.parse(text)));
});
