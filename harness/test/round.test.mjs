import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readJson, readJsonl } from '../lock.mjs';
import { formatBacklog } from '../new-card.mjs';
import { compile, finish, integrationVerify, planRound, queueAdd, queueShow } from '../round.mjs';
import { excludedDirs, scopeSpecs } from '../scope.mjs';

const PKGS = new Map([['@labre/worker', 'services/worker'], ['@labre/injector', 'services/injector'], ['@labre/db', 'supabase'], ['@labre/app', 'apps/app'], ['@labre/shared', 'packages/shared']]);
const card = (id, lane, paths, verify, o = {}) => ({ id, title: id, milestone: 'T', lane, deps: [], model: 'sonnet', effort: 'low', risk: 'normal', paths, docs: [], acceptance: ['x'], verify, ...o });
const BACKLOG = [
  card('W-1', 'server', ['services/worker/src/a/**'], '@labre/worker'),
  card('W-2', 'server', ['services/worker/src/b/**'], '@labre/worker'),
  card('I-1', 'server', ['services/injector/src/**'], '@labre/injector'),
  card('S-1', 'server', ['supabase/migrations/**'], '@labre/db'),
  card('A-1', 'app', ['apps/app/src/x/**'], '@labre/app'),
  card('A-2', 'app', ['apps/app/src/y/**'], '@labre/app', { deps: ['A-1'] }),
  card('X-1', 'server', ['services/**'], '@labre/worker'),
  card('L-1', 'core', ['pnpm-lock.yaml', 'packages/shared/**'], '@labre/shared'),
  card('D-1', 'server', ['services/worker/src/c/**', 'supabase/tests/**'], '@labre/worker @labre/db'),
];
const NORMAL = { mode: 'normal', wip: 1 };
const TP = { mode: 'throughput', wip: 3 };
const NOW = new Date('2026-11-09T05:00:00Z');
const plan = (o) => planRound({ backlog: BACKLOG, state: {}, claims: {}, queue: null, mode: NORMAL, ids: null, pkgs: PKGS, round: 9, now: NOW, ...o });
const groups = (r) => Object.fromEntries(r.slices.map((s) => [s.id, s.group]));

test('normal: 레인이 곧 그룹이고 하위 레인 디렉터리는 없다', () => {
  const r = plan({ ids: ['W-1', 'I-1', 'A-1', 'A-2'] });
  assert.deepEqual(groups(r), { 'W-1': 'server', 'I-1': 'server', 'A-1': 'app', 'A-2': 'app' });
  assert.equal(r.claims['W-1'].dirs, null);
});

test('throughput: 같은 레인에서 패키지가 겹치지 않으면 하위 레인으로 나눈다', () => {
  const r = plan({ mode: TP, ids: ['W-1', 'W-2', 'I-1', 'S-1', 'D-1', 'A-1', 'A-2'] });
  const g = groups(r);
  assert.equal(g['W-1'], g['W-2']); // 같은 패키지 → 같은 하위 레인(순차)
  assert.equal(g['D-1'], g['W-1']); // worker와 supabase를 함께 건드리면 둘을 잇는다
  assert.equal(g['S-1'], g['W-1']);
  assert.notEqual(g['I-1'], g['W-1']);
  assert.equal(g['A-1'], g['A-2']);
  assert.deepEqual(r.claims['I-1'].dirs, ['services/injector']);
  assert.deepEqual(r.claims['W-1'].dirs.sort(), ['services/worker', 'supabase']);
});

test('throughput: 레인 전체 경로(services/**)는 그 레인을 한 그룹으로 묶는다', () => {
  const r = plan({ mode: TP, ids: ['W-1', 'I-1', 'X-1'] });
  const g = groups(r);
  assert.equal(new Set(Object.values(g)).size, 1);
  assert.equal(r.claims['X-1'].dirs, null);
});

test('deps가 끝나지 않았거나 다른 라운드가 잡고 있으면 미룬다', () => {
  const r = plan({ ids: ['A-2'] });
  assert.equal(r.slices.length, 0);
  assert.match(r.deferred[0].why, /deps/);
  const claims = { 'W-1': { lane: 'server', group: 'server', dirs: null, keys: ['services/worker'], round: 8, at: NOW.toISOString() } };
  const n = plan({ ids: ['W-1', 'I-1'], claims });
  assert.deepEqual(n.deferred.map((d) => [d.id, d.why.split(':')[0]]), [['W-1', '진행 중'], ['I-1', '레인 사용 중']]);
  // 처리량 모드의 다른 라운드가 worker만 잡았으면 injector는 지금 돌릴 수 있다
  const tpClaims = { 'W-1': { ...claims['W-1'], dirs: ['services/worker'], group: 'server.1' } };
  const t = plan({ mode: TP, ids: ['W-2', 'I-1'], claims: tpClaims });
  assert.deepEqual(t.slices.map((s) => s.id), ['I-1']);
  assert.match(t.deferred[0].why, /레인 사용 중/);
});

test('pnpm-lock.yaml 슬라이스는 혼자 돈다', () => {
  const r = plan({ ids: ['L-1', 'A-1'] });
  assert.deepEqual(r.slices.map((s) => s.id), ['L-1']);
  assert.match(r.deferred[0].why, /단독/);
});

test('다른 하위 레인이 잡은 패키지는 verify·커밋 범위에서 빠진다', () => {
  const at = NOW.toISOString();
  const claims = {
    'W-1': { lane: 'server', group: 'server.1', dirs: ['services/worker'], round: 9, at },
    'I-1': { lane: 'server', group: 'server.2', dirs: ['services/injector'], round: 9, at },
  };
  const w = BACKLOG[0];
  assert.deepEqual(excludedDirs(w, claims, {}, NOW.getTime()), ['services/injector']);
  assert.ok(scopeSpecs(w, excludedDirs(w, claims, {}, NOW.getTime())).includes(':(exclude)services/injector'));
  // I-1이 끝났으면(state가 claim 뒤) 빼지 않는다
  assert.deepEqual(excludedDirs(w, claims, { 'I-1': { status: 'pass', at: '2026-11-09T06:00:00Z' } }, NOW.getTime()), []);
  // claim이 없는 normal 슬라이스는 예전과 같은 범위다
  assert.deepEqual(excludedDirs(w, {}, {}, NOW.getTime()), []);
});

function repo() {
  const root = mkdtempSync(join(tmpdir(), 'labre-round-'));
  mkdirSync(join(root, 'harness'));
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog(BACKLOG));
  writeFileSync(join(root, 'harness/state.json'), '{}');
  return root;
}

test('compile은 claim·timing을 쓰고 큐에서 꺼내며, 동시에 돌린 두 번째 compile은 같은 카드를 못 집는다', () => {
  const root = repo();
  queueAdd(root, ['W-1', 'I-1', 'A-1']);
  assert.match(queueShow(root), /server: W-1 \(ready\), I-1 \(ready\)/);
  const a = compile(root, { round: 9, fromQueue: true, now: NOW, pkgs: PKGS });
  assert.deepEqual(a.slices.map((s) => s.id), ['W-1', 'I-1', 'A-1']);
  assert.equal(a.mode, 'normal');
  assert.deepEqual(readJson(join(root, 'harness/queue.json'), {}).lanes, { server: [], app: [] });
  const b = compile(root, { round: 10, ids: ['W-1', 'A-2'], now: NOW, pkgs: PKGS });
  assert.deepEqual(b.slices, []);
  assert.deepEqual(readJsonl(join(root, 'harness/timing.jsonl')).map((e) => [e.phase, e.round]), [['round_start', 9], ['round_start', 10]]);
});

test('finish는 보안 BLOCK을 기록하고 그 라운드 claim을 풀며 round_end를 남긴다', () => {
  const root = repo();
  compile(root, { round: 9, ids: ['W-1', 'A-1'], now: NOW, pkgs: PKGS });
  const out = finish(root, { round: 9, result: { securityBlocks: ['W-1', 'W-1'] }, now: NOW, recordUsage: () => {} });
  assert.equal(readFileSync(join(root, 'harness/claims.json'), 'utf8').trim(), '{}');
  const ev = readJsonl(join(root, 'harness/mode-events.jsonl'));
  assert.deepEqual(ev.map((e) => [e.kind, e.round]), [['security_block', 9], ['security_block', 9]]);
  assert.match(out.join('\n'), /claim 2개 해제/);
  assert.equal(readJsonl(join(root, 'harness/timing.jsonl')).at(-1).phase, 'round_end');
  assert.equal(out.at(-1), 'usage 기록함');
});

test('integration-verify는 실패한 슬라이스를 merge fix로, 전체를 integration_verify로 기록한다', () => {
  const root = repo();
  const r = integrationVerify(root, { round: 9, ids: ['W-1', 'I-1'], runVerify: (id) => ({ ok: id !== 'I-1', text: `FAIL ${id}` }), now: NOW });
  assert.equal(r.ok, false);
  const ev = readJsonl(join(root, 'harness/mode-events.jsonl'));
  assert.deepEqual(ev.map((e) => [e.kind, e.id ?? '', e.fix ?? e.ok]), [['merge', 'W-1', false], ['merge', 'I-1', true], ['integration_verify', '', false]]);
});

test('deps가 뒤에 나와도(큐가 레인별이라 순서가 섞여도) 같은 라운드에 넣는다', () => {
  const r = plan({ ids: ['A-2', 'A-1'] });
  assert.deepEqual(r.slices.map((s) => s.id), ['A-1', 'A-2']);
  assert.deepEqual(r.deferred, []);
});

test('compile은 neon·ag-* 슬라이스에만 review 칸을 넣는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'labre-round-'));
  mkdirSync(join(root, 'harness'));
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog([card('N-1', 'server', ['services/worker/src/a/**'], '@labre/worker', { model: 'neon', kind: 'read' }), card('W-1', 'app', ['apps/app/src/x/**'], '@labre/app')]));
  writeFileSync(join(root, 'harness/state.json'), '{}');
  const r = compile(root, { round: 9, ids: ['N-1', 'W-1'], now: NOW, pkgs: PKGS });
  assert.equal(r.slices.find((s) => s.id === 'N-1').review, true); // 새 사다리라 stage_new
  assert.equal('review' in r.slices.find((s) => s.id === 'W-1'), false);
});

test('finish는 끝에 usage 기록 함수를 한 번 부르고, 실패해도 성공으로 끝낸다', () => {
  const calls = [];
  const rootOk = repo();
  compile(rootOk, { round: 9, ids: ['W-1'], now: NOW, pkgs: PKGS });
  const okOut = finish(rootOk, {
    round: 9,
    result: { securityBlocks: ['W-1'] },
    now: NOW,
    recordUsage: (opts) => { calls.push(opts); },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].root, rootOk);
  assert.equal(calls[0].round, 9);
  assert.equal(calls[0].now, NOW);
  assert.equal(okOut.at(-1), 'usage 기록함');

  const rootFail = repo();
  compile(rootFail, { round: 9, ids: ['W-1'], now: NOW, pkgs: PKGS });
  let failCalls = 0;
  const failOut = finish(rootFail, {
    round: 9,
    result: { securityBlocks: ['W-1'] },
    now: NOW,
    recordUsage: () => {
      failCalls++;
      throw Object.assign(new Error('transcript 폴더 없음'), { code: 'ENOENT' });
    },
  });
  assert.equal(failCalls, 1);
  assert.deepEqual(failOut.slice(0, -1), okOut.slice(0, -1));
  assert.equal(failOut.at(-1), 'usage 기록 건너뜀: ENOENT');
  assert.equal(readFileSync(join(rootFail, 'harness/claims.json'), 'utf8').trim(), '{}');
  assert.equal(readJsonl(join(rootFail, 'harness/timing.jsonl')).at(-1).phase, 'round_end');
});
