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

test('대시보드 필드: epic·plain을 받아 한 줄 형식으로 넣고, 없으면 경고만, 규칙 위반은 거부한다', () => {
  const { epic, plain, ...bare } = base();
  const none = validateCard(bare, EXISTING, { packages: PKGS });
  assert.deepEqual(none.errors, []);
  assert.match(none.warnings.join('\n'), /epic 없음/);
  assert.match(none.warnings.join('\n'), /plain 없음/);

  // plain 30자(공백 포함) 통과, 31자 거절
  const plain30 = '가나다라 '.repeat(5) + '가나다라마';
  const plain31 = '가나다라 '.repeat(5) + '가나다라마바';
  assert.equal([...plain30].length, 30);
  assert.equal([...plain31].length, 31);
  assert.deepEqual(validateCard(base({ plain: plain30 }), EXISTING, { packages: PKGS }).errors, []);
  assert.deepEqual(validateCard(base({ plain: plain30 }), EXISTING, { packages: PKGS }).warnings, []);
  assert.match(validateCard(base({ plain: plain31 }), EXISTING, { packages: PKGS }).errors.join('\n'), /30자 이내/);

  // plain 'D-12 …', 'Neon …' 시작 거절, 한글 시작 통과
  assert.match(validateCard(base({ plain: 'D-12 대시보드 연결 다듬기' }), EXISTING, { packages: PKGS }).errors.join('\n'), /카드 번호나 영문/);
  assert.match(validateCard(base({ plain: 'Neon 빌더 규칙 조이기' }), EXISTING, { packages: PKGS }).errors.join('\n'), /카드 번호나 영문/);
  assert.deepEqual(validateCard(base({ plain: '한글로 시작하는 쉬운 제목' }), EXISTING, { packages: PKGS }).errors, []);

  // epic 표 밖 거절, allowNewEpic이면 경고만
  const unknownEpic = validateCard(base({ epic: 'billing' }), EXISTING, { packages: PKGS });
  assert.match(unknownEpic.errors.join('\n'), /billing.*큰 일 표/);
  assert.deepEqual(unknownEpic.warnings, []);
  const allowedEpic = validateCard(base({ epic: 'billing' }), EXISTING, { packages: PKGS, allowNewEpic: true });
  assert.deepEqual(allowedEpic.errors, []);
  assert.match(allowedEpic.warnings.join('\n'), /billing.*큰 일 표/);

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
  assert.throws(() => registerCard(base({ epic: 'billing' }), { root, packages: PKGS, commit: false }), /큰 일 표/);
  const r3 = registerCard(base({ epic: 'billing' }), { root, packages: PKGS, commit: false, allowNewEpic: true });
  assert.equal(r3.card.epic, 'billing');
  assert.match(r3.warnings.join('\n'), /billing.*큰 일 표/);
  const text = readFileSync(join(root, 'harness/backlog.json'), 'utf8');
  assert.equal(text, formatBacklog(JSON.parse(text)));

  // CLI --allow-new-epic
  const cliCard = JSON.stringify(base({ epic: 'billing', verify: 'harness' }));
  const rejected = spawnSync(process.execPath, [NEW_CARD, cliCard, '--dry-run'], { encoding: 'utf8' });
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /billing.*큰 일 표/);
  const accepted = spawnSync(process.execPath, [NEW_CARD, cliCard, '--dry-run', '--allow-new-epic'], { encoding: 'utf8' });
  assert.equal(accepted.status, 0);
  assert.match(accepted.stderr, /경고:.*billing.*큰 일 표/);
});

test('model: Fable은 이유를 밝혀 거부하고, neon은 risk high를 거부한다', () => {
  for (const model of ['fable', 'Fable', 'FABLE-5.1']) {
    assert.match(validateCard(base({ model }), EXISTING, { packages: PKGS }).errors.join(), /Fable은 카드·서브에이전트에 배정하지 않는다/, model);
  }
  const high = validateCard(base({ model: 'neon', kind: 'read', risk: 'high' }), EXISTING, { packages: PKGS });
  assert.match(high.errors.join(), /neon은 risk high/);
  assert.deepEqual(validateCard(base({ model: 'neon', kind: 'read' }), EXISTING, { packages: PKGS }).errors, []);
});

test('kind: neon 카드에는 필수이고 지금 사다리 단계보다 높으면 거부한다. 다른 카드는 받되 쓰지 않는다', () => {
  assert.match(validateCard(base({ model: 'neon' }), EXISTING, { packages: PKGS }).errors.join(), /kind/);
  assert.match(validateCard(base({ model: 'neon', kind: 'big' }), EXISTING, { packages: PKGS }).errors.join(), /kind: read\|test\|narrow\|normal/);
  const tooHigh = validateCard(base({ model: 'neon', kind: 'narrow' }), EXISTING, { packages: PKGS, neonStage: 'test' });
  assert.match(tooHigh.errors.join(), /지금 Neon 단계는 test\. Claude 모델로 등록하거나 사다리가 오를 때까지 기다린다/);
  assert.deepEqual(validateCard(base({ model: 'neon', kind: 'test' }), EXISTING, { packages: PKGS, neonStage: 'test' }).errors, []);
  assert.deepEqual(validateCard(base({ kind: 'normal' }), EXISTING, { packages: PKGS }).errors, []);

  const root = repo();
  writeFileSync(join(root, 'harness/neon-ladder.json'), JSON.stringify({ stage: 'read' }));
  assert.throws(() => registerCard(base({ model: 'neon', kind: 'test' }), { root, packages: PKGS, commit: false }), /지금 Neon 단계는 read/);
  const r = registerCard(base({ model: 'neon', kind: 'read' }), { root, packages: PKGS, commit: false });
  assert.equal(r.card.kind, 'read');
  const text = readFileSync(join(root, 'harness/backlog.json'), 'utf8');
  assert.equal(text, formatBacklog(JSON.parse(text))); // 한 줄 형식 그대로
  assert.equal('kind' in registerCard(base(), { root, packages: PKGS, commit: false }).card, false);
});

test('ag-sonnet·ag-opus: risk normal, effort low|medium|high, kind 필수, 모델별 사다리 단계 안에서만 받는다', () => {
  const check = (o, opts = {}) => validateCard(base({ kind: 'narrow', ...o }), EXISTING, { packages: PKGS, ...opts });
  for (const model of ['ag-sonnet', 'ag-opus']) {
    for (const effort of ['low', 'medium', 'high']) assert.deepEqual(check({ model, effort }).errors, [], `${model} ${effort}`);
    for (const effort of ['xhigh', 'max']) assert.match(check({ model, effort }).errors.join(), /effort.*low\|medium\|high.*xhigh·max/, `${model} ${effort}`);
    assert.match(check({ model, risk: 'high' }).errors.join(), new RegExp(`${model}은 risk high`));
    assert.match(validateCard(base({ model }), EXISTING, { packages: PKGS }).errors.join(), /kind/);
  }
  // 모델 키가 따로: neon 단계가 낮아도 ag 단계(기본 narrow)는 따로 본다
  assert.deepEqual(check({ model: 'ag-sonnet' }, { neonStage: 'read' }).errors, []);
  assert.match(check({ model: 'ag-opus', kind: 'normal' }).errors.join(), /지금 ag-opus 단계는 narrow\. Claude 모델로 등록하거나 사다리가 오를 때까지 기다린다/);
  assert.deepEqual(check({ model: 'ag-opus', kind: 'normal' }, { stages: { 'ag-opus': 'normal' } }).errors, []);
  assert.match(check({ model: 'ag-sonnet', kind: 'test' }, { stages: { 'ag-sonnet': 'read' } }).errors.join(), /지금 ag-sonnet 단계는 read/);
  // neon은 xhigh·max를 그대로 받는다
  assert.deepEqual(validateCard(base({ model: 'neon', kind: 'read', effort: 'max' }), EXISTING, { packages: PKGS }).errors, []);
  // Fable 거부는 그대로
  assert.match(validateCard(base({ model: 'ag-fable' }), EXISTING, { packages: PKGS }).errors.join(), /Fable은/);
});

test('ag 카드 등록은 neon-ladder.json의 그 모델 키(없으면 neon.json agStartStage)를 단계로 쓴다', () => {
  const root = repo();
  const card = (o) => base({ model: 'ag-sonnet', kind: 'narrow', effort: 'high', ...o });
  assert.throws(() => registerCard(card({ kind: 'normal' }), { root, packages: PKGS, commit: false }), /지금 ag-sonnet 단계는 narrow/);
  assert.equal(registerCard(card(), { root, packages: PKGS, commit: false }).card.model, 'ag-sonnet');
  writeFileSync(join(root, 'harness/neon-ladder.json'), JSON.stringify({ stage: 'read', 'ag-sonnet': { stage: 'normal', streak: 0, fallbacks: 0 } }));
  assert.equal(registerCard(card({ kind: 'normal' }), { root, packages: PKGS, commit: false }).card.kind, 'normal');
  assert.throws(() => registerCard(card({ model: 'ag-opus', kind: 'normal' }), { root, packages: PKGS, commit: false }), /지금 ag-opus 단계는 narrow/);
  assert.throws(() => registerCard(card({ effort: 'xhigh' }), { root, packages: PKGS, commit: false }), /xhigh/);
});

// ---- D-472: Neon·ag 카드 글 검사(경고만, 등록은 막지 않는다) ----
const neonCard = (acceptance, o = {}) => base({ lane: 'core', model: 'neon', kind: 'read', paths: ['harness/x.mjs'], verify: 'harness', acceptance, ...o });
const warnsOf = (c) => validateCard(c, EXISTING, { packages: PKGS }).warnings.filter((w) => /^AC\d/.test(w));

test('D-472 카드 글 검사: neon·ag 카드 acceptance의 verify.mjs 요구·허용 밖 명령·멈추라는 말·저장소 밖 경로를 AC 번호와 함께 경고하고 등록은 막지 않는다', () => {
  const cases = [
    ['node harness/verify.mjs D-1이 통과한다', 1, /하네스가 돌린다/],
    ['`python3 x.py`로 값을 센다', 1, /허용된 명령|허용 명령/],
    ['`find . -name a`로 찾는다', 1, /허용/],
    ['`rm -rf x`로 지운다', 1, /허용/],
    ['`chmod +x a`를 한다', 1, /허용/],
    ['npx tsc를 돌린다', 1, /허용/],
    ['pnpm --filter @labre/worker test가 통과한다', 1, /허용/],
    ['pnpm test가 통과한다', 1, /허용/],
    ["node -e 'console.log(1)'로 확인한다", 1, /허용/],
    ['jq로 JSON을 읽는다', 1, /허용/],
    ['막히면 blocked로 멈춘다', 1, /not_done/],
    ['paths 밖 시험이 깨지면 고치지 말고 blocked(paths_insufficient)', 1, /not_done/],
    ['~/notes/a.md를 읽는다', 1, /저장소 밖|git이 무시/],
    ['/Users/<가림:사용자>/ledger/a.md를 읽는다', 1, /저장소 밖|git이 무시/],
    ['.qa/shot.png를 본다', 1, /저장소 밖|git이 무시/],
    ['harness/timing.jsonl의 줄을 센다', 1, /저장소 밖|git이 무시/],
  ];
  for (const [text, n, why] of cases) {
    for (const model of ['neon', 'ag-sonnet', 'ag-opus']) {
      const r = validateCard(neonCard(['앞 조건', text], { model, effort: 'low' }), EXISTING, { packages: PKGS });
      assert.deepEqual(r.errors, [], `${model} ${text}`);
      const ws = r.warnings.filter((w) => /^AC\d/.test(w));
      assert.equal(ws.length, n, `${model} ${text}: ${ws.join('|')}`);
      assert.match(ws[0], /^AC2/, text);
      assert.match(ws[0], why, text);
    }
  }
  // 한 AC에 여러 위반이 있어도 경고는 위반마다 한 줄
  assert.equal(warnsOf(neonCard(['node harness/verify.mjs를 돌리고 막히면 blocked로 멈춘다'])).length, 2);
});

test('D-472 카드 글 검사: Claude 모델 카드와 깨끗한 neon 카드는 경고가 없다', () => {
  const dirty = ['node harness/verify.mjs D-1이 통과한다', '`python3 x.py`', 'pnpm test', '막히면 blocked로 멈춘다', '~/a와 .qa/b'];
  for (const model of ['sonnet', 'opus', 'haiku']) assert.deepEqual(warnsOf(neonCard(dirty, { model, kind: undefined })), [], model);
  assert.deepEqual(warnsOf(neonCard(['harness/x.mjs가 값 2를 돌려준다', 'harness/test/x.test.mjs의 시험이 통과한다', '허용된 시험 범위 안의 시험이 깨지면 고친다', 'find와 rm 낱말이 글에 있어도 명령이 아니면 괜찮다'])), []);
});

test('D-472 카드 글 검사: D-378·D-425 원문 조각(막히면 blocked, paths 밖 시험은 고치지 말고 blocked)에 경고하고, registerCard는 그대로 등록한다', () => {
  assert.equal(warnsOf(neonCard(['verify가 통과한다. 막히면 blocked로 멈춘다'])).length, 1);
  assert.equal(warnsOf(neonCard(['paths 밖 시험은 고치지 말고 blocked로 멈춘다'])).length, 1);
  const out = registerCard(neonCard(['막히면 blocked로 멈춘다']), { root: repo(), commit: false, dryRun: true, packages: new Set(['@labre/app']) });
  assert.ok(out.warnings.some((w) => /^AC1/.test(w)));
});
