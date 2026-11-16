import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, evaluate, readMode, record, setLiveBudgetTrigger, statusLine, turnOff, turnOn } from '../mode.mjs';

const MODE = fileURLToPath(new URL('../mode.mjs', import.meta.url));
const NOW = new Date('2026-11-09T05:00:00Z');
const iso = (minFromNow) => new Date(NOW.getTime() + minFromNow * 60_000).toISOString();
const usage = (five, seven, { at = iso(-1), fiveReset = iso(200), sevenReset = iso(3 * 24 * 60) } = {}) => ({ at, fiveHour: { pct: five, resetsAt: fiveReset }, sevenDay: { pct: seven, resetsAt: sevenReset } });
const budget = (a = 0, k = 0) => ({ caps: { anthropicUsd: 5, kernelUsd: 1 }, spent: { anthropicUsd: a, kernelUsd: k }, runs: [] });
const throughput = { mode: 'throughput', since: iso(-60), wip: 3 };

function root() {
  const r = mkdtempSync(join(tmpdir(), 'labre-mode-'));
  mkdirSync(join(r, 'harness'));
  writeFileSync(join(r, 'harness/live-budget.json'), JSON.stringify(budget(1, 0.1)));
  return r;
}
const put = (r, name, v) => writeFileSync(join(r, 'harness', name), typeof v === 'string' ? v : JSON.stringify(v));

test('기본은 normal이다', () => {
  assert.equal(readMode(root()).mode, 'normal');
});

test('켜기는 --confirm-user-request와 누가·왜가 있어야 한다', () => {
  const r = root();
  assert.throws(() => turnOn(r, { by: 'user', reason: 'x', now: NOW }), /confirm-user-request/);
  assert.throws(() => turnOn(r, { confirm: true, reason: 'x', now: NOW }), /by/);
  assert.throws(() => turnOn(r, { confirm: true, by: 'user', now: NOW }), /reason/);
  const m = turnOn(r, { confirm: true, by: '사용자', reason: '창 리셋 직후 스프린트', wip: 9, now: NOW });
  assert.equal(m.mode, 'throughput');
  assert.equal(m.wip, 6); // 상한
  assert.equal(m.by, '사용자');
  assert.equal(readMode(r).reason, '창 리셋 직후 스프린트');
  const off = turnOff(r, { by: 'control-tower', reason: '사용자가 끄라고 함', now: NOW });
  assert.equal(off.mode, 'normal');
  assert.equal(off.last.mode, 'throughput');
});

test('사용률·live 트리거가 이미 걸려 있으면 켜지 않는다', () => {
  const r = root();
  put(r, '.usage-window.json', usage(82, 10));
  assert.throws(() => turnOn(r, { confirm: true, by: 'u', reason: 'x', now: NOW }), /5시간 82%/);
  put(r, '.usage-window.json', usage(10, 10));
  put(r, 'live-budget.json', budget(3.6, 0));
  assert.throws(() => turnOn(r, { confirm: true, by: 'u', reason: 'x', now: NOW, force: true }), /live 예산 72%/);
});

test('사용률 트리거: 5시간, 예측, 주간, 주간 페이스, 오래된 값은 무시', () => {
  const ev = (u, history = []) => evaluate({ mode: throughput, events: [], usage: u, history, budget: budget(), now: NOW }).reasons.join(' | ');
  assert.equal(ev(usage(50, 10)), '');
  assert.match(ev(usage(80, 10)), /5시간 80%/);
  // 20분 전 30% → 지금 50%: 분당 1%, 리셋까지 200분 → 250% 예측
  assert.match(ev(usage(50, 10), [usage(30, 10, { at: iso(-21) })]), /리셋 시점 예측/);
  assert.match(ev(usage(10, 76)), /주간 76%/);
  // 주간 리셋 3일 남음 → 경과 4/7=57%. 73% > 57+15
  assert.match(ev(usage(10, 73)), /주간 페이스/);
  assert.equal(ev(usage(99, 99, { at: iso(-90) })), '');
});

test('품질 트리거: 통합 verify 연속 2회 실패, rebase-fix 10건 중 3건, 한 라운드 보안 BLOCK 2회', () => {
  const t = (m) => iso(m);
  const ev = (events) => evaluate({ mode: throughput, events, usage: null, history: [], budget: budget(), now: NOW }).reasons.join(' | ');
  assert.equal(ev([{ t: t(-50), kind: 'integration_verify', ok: false }, { t: t(-40), kind: 'integration_verify', ok: true }, { t: t(-30), kind: 'integration_verify', ok: false }]), '');
  assert.match(ev([{ t: t(-40), kind: 'integration_verify', ok: false }, { t: t(-30), kind: 'integration_verify', ok: false }]), /통합 verify 연속 실패 2/);
  // 켜기 전 실패는 세지 않는다
  assert.equal(ev([{ t: t(-90), kind: 'integration_verify', ok: false }, { t: t(-30), kind: 'integration_verify', ok: false }]), '');
  const merges = (fixes) => Array.from({ length: 10 }, (_, i) => ({ t: t(-50 + i), kind: 'merge', id: `X-${i}`, fix: i < fixes }));
  assert.equal(ev(merges(2)), '');
  assert.match(ev(merges(3)), /rebase·merge 수정 3\/10/);
  assert.equal(ev([{ t: t(-30), kind: 'security_block', id: 'A', round: 4 }, { t: t(-20), kind: 'security_block', id: 'B', round: 5 }]), '');
  assert.match(ev([{ t: t(-30), kind: 'security_block', id: 'A', round: 5 }, { t: t(-20), kind: 'security_block', id: 'B', round: 5 }]), /보안 BLOCK 2회/);
});

test('live 예산 70%와 만료', () => {
  assert.match(evaluate({ mode: throughput, events: [], usage: null, history: [], budget: budget(0, 0.7), now: NOW }).reasons.join(), /live 예산 70%/);
  assert.match(evaluate({ mode: { ...throughput, expiresAt: iso(-1) }, events: [], usage: null, history: [], budget: budget(), now: NOW }).reasons.join(), /만료/);
});

test('check는 트리거가 걸리면 normal로 내리고 cooldown 동안 다시 켜지 않는다', () => {
  const r = root();
  put(r, '.usage-window.json', usage(10, 10));
  turnOn(r, { confirm: true, by: 'u', reason: 'x', now: new Date(NOW.getTime() - 60 * 60_000) });
  record(r, { kind: 'integration_verify', ok: false }, { now: new Date(NOW.getTime() - 20 * 60_000) });
  record(r, { kind: 'integration_verify', ok: false }, { now: new Date(NOW.getTime() - 10 * 60_000) });
  const res = check(r, { now: NOW });
  assert.equal(res.changed, true);
  const m = readMode(r);
  assert.equal(m.mode, 'normal');
  assert.equal(m.by, 'auto');
  assert.match(m.reason, /통합 verify/);
  assert.equal(m.cooldownUntil, usage(10, 10).fiveHour.resetsAt);
  assert.throws(() => turnOn(r, { confirm: true, by: 'u', reason: 'again', now: NOW }), /cooldown/);
  assert.equal(turnOn(r, { confirm: true, by: 'u', reason: 'again', force: true, now: NOW }).mode, 'throughput');
  assert.equal(check(r, { now: NOW }).changed, false); // 새 기간에는 옛 실패를 세지 않는다
});

test('CLI: on은 플래그 없이 거부, status는 한 줄', () => {
  const env = { ...process.env, LABRE_HARNESS_ROOT: root() };
  const run = (...a) => spawnSync(process.execPath, [MODE, ...a], { encoding: 'utf8', env });
  const no = run('on', '--by', 'u', '--reason', 'x');
  assert.equal(no.status, 1);
  assert.match(no.stderr, /confirm-user-request/);
  assert.equal(run('on', '--confirm-user-request', '--by', 'u', '--reason', 'x', '--wip', '2').status, 0);
  assert.match(run('status').stdout, /throughput.*wip 2/);
  assert.equal(run('off', '--by', 'u').status, 0);
  assert.match(run('status').stdout, /normal/);
  assert.equal(run('record', 'integration-verify', 'fail', '--round', '3').status, 0);
  assert.equal(run('record', 'bogus').status, 2);
});

test('live 예산 트리거를 끄면(false·off) 사유를 내지 않고 켜기도 거부하지 않는다. 다른 트리거와 숫자 CAPS는 그대로', () => {
  for (const off of [false, 'off']) {
    const mode = { ...throughput, fallback: { liveBudgetPct: off } };
    const res = evaluate({ mode, events: [], usage: null, history: [], budget: budget(5, 1), now: NOW });
    assert.equal(res.reasons.length, 0);
    assert.equal(readMode(mkRoot(mode)).fallback.liveBudgetPct, false);
  }
  const r = root();
  put(r, 'live-budget.json', budget(3.6, 0));
  put(r, 'mode.json', { fallback: { liveBudgetPct: false } });
  assert.equal(turnOn(r, { confirm: true, by: 'u', reason: 'x', now: NOW }).mode, 'throughput');
  put(r, '.usage-window.json', usage(82, 10));
  assert.throws(() => turnOn(r, { confirm: true, by: 'u', reason: 'x', now: NOW, force: true }), /5시간 82%/);
  assert.equal(readMode(mkRoot({ fallback: { liveBudgetPct: 95 } })).fallback.liveBudgetPct, 80);
  assert.match(evaluate({ mode: readMode(mkRoot({ ...throughput, fallback: { liveBudgetPct: 95 } })), events: [], usage: null, history: [], budget: budget(4.1, 0), now: NOW }).reasons.join(), /live 예산 82%/);
});

function mkRoot(mode) {
  const r = root();
  put(r, 'mode.json', mode);
  return r;
}

test('turnOn --no-live-budget-trigger와 setLiveBudgetTrigger: 모드·since·wip는 그대로, 기록이 남는다', () => {
  const r = root();
  const on = turnOn(r, { confirm: true, by: 'u', reason: 'x', wip: 2, now: NOW, liveBudgetTrigger: false });
  assert.equal(on.fallback.liveBudgetPct, false);
  put(r, 'live-budget.json', budget(5, 1));
  assert.equal(check(r, { now: NOW }).changed, false);
  const r2 = root();
  const before = turnOn(r2, { confirm: true, by: 'u', reason: 'x', wip: 2, now: NOW });
  assert.throws(() => setLiveBudgetTrigger(r2, { enabled: false, by: 'u', reason: 'x', now: NOW }), /confirm-user-request/);
  assert.throws(() => setLiveBudgetTrigger(r2, { confirm: true, enabled: false, by: 'u', now: NOW }), /--reason/);
  setLiveBudgetTrigger(r2, { confirm: true, enabled: false, by: '사용자', reason: '지시', now: NOW });
  const after = readMode(r2);
  for (const k of ['mode', 'since', 'wip', 'by', 'reason']) assert.equal(after[k], before[k]);
  assert.equal(after.fallback.liveBudgetPct, false);
  assert.match(statusLine(r2, NOW), /live 예산 트리거 꺼짐/);
  const ev = readFileSync(join(r2, 'harness/mode-events.jsonl'), 'utf8');
  assert.match(ev, /live_budget_trigger/);
  assert.match(ev, /사용자/);
  setLiveBudgetTrigger(r2, { confirm: true, enabled: true, by: 'u', reason: 'back', now: NOW });
  assert.equal(readMode(r2).fallback.liveBudgetPct, 70);
});
