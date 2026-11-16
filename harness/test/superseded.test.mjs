import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { planRound } from '../round.mjs';
import { superseded } from '../scope.mjs';

const card = (id, title, o = {}) => ({ id, title, milestone: 'T', lane: 'server', deps: [], model: 'sonnet', effort: 'low', risk: 'normal', paths: ['services/worker/src/a/**'], docs: [], acceptance: ['x'], verify: '@labre/worker', ...o });
const PKGS = new Map([['@labre/worker', 'services/worker']]);
const base = { state: {}, claims: {}, queue: null, mode: { mode: 'normal', wip: 1 }, pkgs: PKGS, round: 1 };

test('superseded: 제목 앞머리 [대체됨 만 표시로 본다', () => {
  assert.equal(superseded({ title: '[대체됨: x] 못 찾으면' }), true);
  assert.equal(superseded({ title: '못 찾으면 [대체됨' }), false);
  assert.equal(superseded({ title: '일반' }), false);
});

test('round: 대체됨 카드는 후보에서 빠지고 --ids로 불러도 이유를 달아 미룬다', () => {
  const backlog = [card('S-1', '[대체됨: y] a'), card('S-2', 'b')];
  const auto = planRound({ ...base, backlog, ids: null });
  assert.deepEqual(auto.slices.map((s) => s.id), ['S-2']);
  const named = planRound({ ...base, backlog, ids: ['S-1', 'S-2'] });
  assert.deepEqual(named.slices.map((s) => s.id), ['S-2']);
  assert.deepEqual(named.deferred, [{ id: 'S-1', why: '대체됨' }]);
});

test('next.mjs: 실제 백로그에서 D-138은 준비 목록에 없다', () => {
  const r = spawnSync('node', [new URL('../next.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(!JSON.stringify(JSON.parse(r.stdout)).includes('"D-138"'));
  const d138 = JSON.parse(readFileSync(new URL('../backlog.json', import.meta.url), 'utf8')).find((s) => s.id === 'D-138');
  assert.ok(superseded(d138));
});
