// round.workflow.js를 가짜 런타임(agent, parallel, log, phase)으로 돌린다.
// 모드가 바꾸는 것은 동시 진행 수뿐이고, 보안 리뷰·상위 모델 재시도 같은 게이트는 두 모드에서 같은지 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const SRC = readFileSync(new URL('../round.workflow.js', import.meta.url), 'utf8').replace(/^export const meta =/m, 'const meta =');
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

async function runWorkflow(args, { verdict = () => ({ status: 'pass' }), severe = () => [] } = {}) {
  const calls = [];
  let live = 0;
  let peak = 0;
  const tick = () => new Promise((r) => setImmediate(r));
  const agent = async (prompt, opts) => {
    live++;
    peak = Math.max(peak, live);
    calls.push({ prompt, ...opts });
    await tick();
    await tick();
    live--;
    const id = prompt.match(/^SLICE:(\S+)/)?.[1];
    if (opts.phase === 'Integrate') return { ok: true, failed: [], note: 'PASS' };
    if (opts.label?.startsWith('review:')) return { severe: severe(id) };
    return { id, note: 'n', ...verdict(id, opts) };
  };
  const parallel = (thunks) => Promise.all(thunks.map((t) => t().catch(() => null)));
  const fn = new AsyncFunction('args', 'agent', 'parallel', 'log', 'phase', SRC);
  const result = await fn(args, agent, parallel, () => {}, () => {});
  return { result, calls, peak };
}

const s = (id, lane, o = {}) => ({ id, lane, deps: [], model: 'sonnet', effort: 'low', risk: 'normal', group: lane, ...o });

test('normal: 레인끼리는 동시에, 레인 안은 순서대로 돈다(예전과 같음)', async () => {
  const { result, peak, calls } = await runWorkflow({ round: 1, slices: [s('A', 'app'), s('B', 'app'), s('W', 'server')] });
  assert.equal(result.pass, 3);
  assert.equal(result.mode, 'normal');
  assert.equal(peak, 2);
  assert.equal(result.integration, null);
  assert.ok(!calls.some((c) => c.phase === 'Integrate'));
});

test('throughput: 하위 레인을 동시에 돌리되 wip를 넘지 않는다', async () => {
  const slices = ['a', 'b', 'c', 'd', 'e'].map((x) => s(x, 'server', { group: `server.${x}` }));
  const { result, peak } = await runWorkflow({ round: 2, mode: 'throughput', wip: 3, slices });
  assert.equal(result.pass, 5);
  assert.equal(peak, 3);
});

test('throughput wip 1에서 다른 그룹의 deps를 기다려도 교착되지 않는다', async () => {
  const slices = [s('B', 'server', { group: 'server.1', deps: ['A'] }), s('A', 'server', { group: 'server.2' })];
  const { result } = await runWorkflow({ round: 3, mode: 'throughput', wip: 1, slices });
  assert.equal(result.pass, 2);
});

for (const mode of ['normal', 'throughput']) {
  test(`${mode}: risk high는 opus/high 보안 리뷰, BLOCK이면 opus 수정, blocked면 상위 모델 재시도`, async () => {
    const slices = [s('H', 'core', { risk: 'high' }), s('N', 'app', { model: 'haiku' })];
    const { result, calls } = await runWorkflow({ round: 4, mode, wip: 2, slices }, {
      verdict: (id, o) => ({ status: id === 'N' && o.model === 'haiku' ? 'blocked' : 'pass' }),
      severe: () => ['평문 로그'],
    });
    const review = calls.find((c) => c.label === 'review:H');
    assert.equal(review.model, 'opus');
    assert.equal(review.effort, 'high');
    assert.match(review.prompt, /--as review/);
    const fix = calls.find((c) => c.label === 'fix:H');
    assert.equal(fix.model, 'opus');
    assert.ok(calls.some((c) => c.label === 'N+' && c.model === 'sonnet'));
    assert.deepEqual(result.securityBlocks, ['H']);
    assert.equal(result.pass, 2);
    assert.equal(Boolean(result.integration), mode === 'throughput');
  });
}
