import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readJsonl } from '../lock.mjs';
import { mark, render, reviewDue, roundWindow, summarize, timingFile } from '../timing.mjs';

const at = (min) => new Date(Date.UTC(2026, 10, 9, 0, min)).toISOString();
const ev = (min, id, phase, extra = {}) => ({ t: at(min), id, phase, ...extra });

const EVENTS = [
  ev(0, 'A', 'card_created'),
  ev(5, '-', 'round_start', { round: 7, ids: ['A', 'B'], mode: 'throughput', wip: 2 }),
  ev(6, 'A', 'builder_start'),
  ev(7, 'B', 'builder_start'),
  ev(15, 'A', 'verify', { ms: 120_000, ok: false }),
  ev(18, 'A', 'verify', { ms: 90_000, ok: true }),
  ev(20, 'A', 'done', { status: 'pass' }),
  ev(21, 'A', 'review_start'),
  ev(26, 'A', 'review_end'),
  ev(25, 'B', 'verify', { ms: 60_000, ok: true }),
  ev(27, 'B', 'done', { status: 'pass' }),
  ev(65, '-', 'round_end', { round: 7 }),
];

test('round_start 창으로 슬라이스 단계 시간과 동시 진행을 계산한다', () => {
  const win = roundWindow(EVENTS, [], 7);
  assert.deepEqual(win.ids, ['A', 'B']);
  const s = summarize(EVENTS, win);
  const a = s.rows.find((r) => r.id === 'A');
  assert.equal(a.wait, 6 * 60_000);
  assert.equal(a.build, 14 * 60_000);
  assert.equal(a.verifyRuns, 2);
  assert.equal(a.verifyFails, 1);
  assert.equal(a.verifyMs, 210_000);
  assert.equal(a.review, 5 * 60_000);
  assert.equal(s.passed, 2);
  assert.equal(s.peakWip, 2);
  assert.equal(s.wall, 60 * 60_000);
  assert.equal(s.perHour, 2);
  assert.equal(s.avgWip, +((14 + 20) / 60).toFixed(2));
  assert.match(render(7, win, s), /최대 동시 2/);
});

test('round_start가 없으면 metrics.jsonl 창을 쓴다', () => {
  const win = roundWindow([], [{ round: 3, since: at(0), until: at(30), slices: { X: {} } }], 3);
  assert.deepEqual(win, { ids: ['X'], since: at(0), until: at(30) });
  assert.equal(roundWindow([], [], 9), null);
});

test('mark는 lock 아래 한 줄씩 남기고 CLI mark도 같은 파일에 쓴다', () => {
  const root = mkdtempSync(join(tmpdir(), 'labre-timing-'));
  mark('A', 'builder_start', {}, { root });
  mark('A', 'verify', { ms: 5, ok: true }, { root });
  const rows = readJsonl(timingFile(root));
  assert.deepEqual(rows.map((r) => r.phase), ['builder_start', 'verify']);
  assert.equal(rows[1].ms, 5);
  const cli = fileURLToPath(new URL('../timing.mjs', import.meta.url));
  const bad = spawnSync(process.execPath, [cli, 'mark', 'A', 'Bad Phase'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
});

test('R-011: reviewDue는 review_required 뒤 review_end가 없는 슬라이스만 낸다', () => {
  const events = [
    ev(0, 'R', 'done', { status: 'pass' }), ev(0, 'R', 'review_required'), ev(5, 'R', 'review_end'), // 라운드 안 리뷰
    ev(9, 'R', 'done', { status: 'pass' }), ev(9, 'R', 'review_required'), // BLOCK 뒤 수정 pass는 다시 세지 않는다
    ev(10, 'X', 'review_end'), ev(11, 'X', 'review_required'), // 라운드 밖, 리뷰 전
    ev(12, 'N', 'done', { status: 'pass' }), // normal
  ];
  assert.deepEqual(reviewDue(events), ['X']);
});
