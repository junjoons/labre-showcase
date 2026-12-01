#!/usr/bin/env node
// 슬라이스 단계 시각을 harness/timing.jsonl에 남기고 라운드별로 요약한다. LLM을 쓰지 않는다.
// 기록하는 곳: new-card(card_created), card --as builder|review|fix(<역할>_start), verify(verify, ms, ok),
// 보안 리뷰어(review_end), done(done, status), round compile/finish(round_start, round_end).
// 사용: node harness/timing.mjs --round N | --since ISO   ·   node harness/timing.mjs mark <id> <phase>
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onPhase } from './dash.mjs';
import { ROOT, appendJsonl, readJsonl } from './lock.mjs';

export const timingFile = (root = ROOT) => join(root, 'harness/timing.jsonl');

/** 한 줄을 남긴다. 기록 실패가 본 작업을 막지 않는다 */
export function mark(id, phase, extra = {}, { root = ROOT, now = new Date() } = {}) {
  try {
    appendJsonl('timing', timingFile(root), { t: now.toISOString(), id, phase, ...extra }, { root, timeoutMs: 10_000 });
  } catch {}
  onPhase(id, phase, { root }); // 대시보드 카드 단계(실시간). 꺼져 있거나 실패해도 던지지 않는다
}

/** risk high pass(review_required) 뒤에 review_end가 없는 슬라이스. 보안 수정 뒤의 두 번째 pass는 첫 표시 기준이라 다시 세지 않는다 */
export function reviewDue(events) {
  const due = [];
  for (const id of new Set(events.filter((e) => e.phase === 'review_required').map((e) => e.id))) {
    const first = events.find((e) => e.id === id && e.phase === 'review_required');
    if (!events.some((e) => e.id === id && e.phase === 'review_end' && e.t >= first.t)) due.push(id);
  }
  return due;
}

const ms = (a, b) => (a && b ? Date.parse(b) - Date.parse(a) : null);
const fmt = (x) => (x == null ? '-' : x < 60_000 ? `${Math.round(x / 1000)}s` : `${(x / 60_000).toFixed(1)}m`);

/** 라운드 N의 슬라이스와 시간 창을 찾는다. round_start가 없으면 metrics.jsonl의 창을 쓴다 */
export function roundWindow(events, metrics, round, now = new Date()) {
  const start = events.findLast((e) => e.phase === 'round_start' && e.round === round);
  if (start) {
    const end = events.find((e) => e.phase === 'round_end' && e.round === round && e.t >= start.t);
    return { ids: start.ids ?? [], since: start.t, until: end?.t ?? now.toISOString(), mode: start.mode, wip: start.wip };
  }
  const m = metrics.find((x) => x.round === round);
  if (!m) return null;
  return { ids: Object.keys(m.slices ?? {}), since: m.since, until: m.until ?? now.toISOString() };
}

/** 슬라이스별 단계 시간과 라운드 지표를 계산한다 */
export function summarize(events, win) {
  const rows = [];
  const intervals = [];
  for (const id of win.ids) {
    const all = events.filter((e) => e.id === id);
    const inWin = all.filter((e) => e.t >= win.since && e.t <= win.until);
    const created = all.find((e) => e.phase === 'card_created');
    const start = inWin.find((e) => e.phase === 'builder_start');
    const done = inWin.findLast((e) => e.phase === 'done');
    const verifies = inWin.filter((e) => e.phase === 'verify');
    const rStart = inWin.find((e) => e.phase === 'review_start');
    const rEnd = inWin.findLast((e) => e.phase === 'review_end');
    const firstDone = start && inWin.find((e) => e.phase === 'done' && e.t >= start.t);
    const row = {
      id,
      status: done?.status ?? 'open',
      wait: ms(created?.t, start?.t),
      build: ms(start?.t, firstDone?.t),
      verifyRuns: verifies.length,
      verifyFails: verifies.filter((e) => e.ok === false).length,
      verifyMs: verifies.reduce((a, e) => a + (e.ms ?? 0), 0),
      review: ms(rStart?.t, rEnd?.t),
      total: ms(start?.t, done?.t),
    };
    if (start && done) intervals.push([Date.parse(start.t), Date.parse(done.t)]);
    rows.push(row);
  }
  const wall = ms(win.since, win.until);
  const busy = intervals.reduce((a, [s, e]) => a + (e - s), 0);
  let peak = 0;
  for (const [s] of intervals) peak = Math.max(peak, intervals.filter(([a, b]) => a <= s && s < b).length);
  const passed = rows.filter((r) => r.status === 'pass').length;
  return {
    rows,
    wall,
    passed,
    perHour: wall ? +(passed / (wall / 3_600_000)).toFixed(2) : 0,
    avgWip: wall ? +(busy / wall).toFixed(2) : 0, // Little: 평균 동시 진행 = 빌드 시간 합 / 벽시계
    peakWip: peak,
    verifyMs: rows.reduce((a, r) => a + r.verifyMs, 0),
  };
}

export function render(round, win, s) {
  const out = [`라운드 ${round}${win.mode ? ` · ${win.mode}${win.wip ? ` wip ${win.wip}` : ''}` : ''} · ${win.since} ~ ${win.until}`];
  out.push(`벽시계 ${fmt(s.wall)} · pass ${s.passed}/${s.rows.length} · 시간당 ${s.perHour} · 평균 동시 ${s.avgWip} · 최대 동시 ${s.peakWip} · verify 합계 ${fmt(s.verifyMs)}`);
  out.push('슬라이스  상태  대기  빌드  verify(실패)  리뷰  합계');
  for (const r of s.rows) out.push(`${r.id}  ${r.status}  ${fmt(r.wait)}  ${fmt(r.build)}  ${r.verifyRuns}회 ${fmt(r.verifyMs)}(${r.verifyFails})  ${fmt(r.review)}  ${fmt(r.total)}`);
  return out.slice(0, 40).join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  if (argv[0] === 'mark') {
    const [, id, phase] = argv;
    if (!id || !/^[a-z_]+$/.test(phase ?? '')) { console.error('사용법: timing.mjs mark <id> <phase>'); process.exit(2); }
    mark(id, phase);
    process.exit(0);
  }
  const events = readJsonl(timingFile());
  const metrics = readJsonl(join(ROOT, 'harness/metrics.jsonl'));
  let round = Number(arg('--round'));
  let win;
  if (arg('--since')) {
    const ids = [...new Set(events.filter((e) => e.t >= arg('--since') && e.id && e.id !== '-').map((e) => e.id))];
    win = { ids, since: arg('--since'), until: new Date().toISOString() };
    round = '-';
  } else {
    if (!round) round = events.findLast((e) => e.phase === 'round_start')?.round ?? metrics.at(-1)?.round;
    win = round ? roundWindow(events, metrics, round) : null;
  }
  if (!win) { console.error('라운드 기록이 없다. --round N 또는 --since ISO'); process.exit(2); }
  console.log(render(round, win, summarize(events, win)));
}
