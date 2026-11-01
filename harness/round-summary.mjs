#!/usr/bin/env node
// 관리자 호출 모드를 정한다. 사건이 있으면 심리 모드(opus/high), 없으면 평시 모드(sonnet/low).
import { existsSync, readFileSync } from 'node:fs';
const url = (p) => new URL(p, import.meta.url);
const read = (u, d) => (existsSync(u) ? readFileSync(u, 'utf8') : d);
const backlog = JSON.parse(readFileSync(url('backlog.json'), 'utf8'));
const state = JSON.parse(read(url('state.json'), '{}'));
const rulings = read(url('../docs/RULINGS.md'), '');
const last = read(url('metrics.jsonl'), '').split('\n').filter(Boolean).at(-1);
const metrics = last ? JSON.parse(last) : null;

const cases = [];
for (const [id, s] of Object.entries(state)) {
  if (s.status === 'blocked' && !rulings.includes(`[${id}`)) cases.push({ type: 'blocked', id, note: s.note });
}
for (const [id, s] of Object.entries(metrics?.slices ?? {})) {
  if (s.verifyRuns >= 3 && state[id]?.status !== 'blocked') cases.push({ type: 'repeated-failure', id, note: `verify ${s.verifyRuns}회` });
}
// 남은 슬라이스가 있는데 막힌 조상 때문에 아무것도 못 하는 레인
const open = backlog.filter((s) => !state[s.id] || state[s.id].status === 'blocked');
const ready = (s) => !state[s.id] && s.deps.every((d) => state[d]?.status === 'pass');
const blockedIds = new Set(Object.keys(state).filter((id) => state[id].status === 'blocked'));
const dependsOnBlocked = (s, seen = new Set()) => s.deps.some((d) => {
  if (blockedIds.has(d)) return true;
  if (seen.has(d)) return false;
  seen.add(d);
  return dependsOnBlocked(backlog.find((x) => x.id === d), seen);
});
if (blockedIds.size) for (const lane of new Set(open.map((s) => s.lane))) {
  const rest = open.filter((s) => s.lane === lane && !state[s.id]);
  if (rest.length && !rest.some(ready) && rest.every((s) => dependsOnBlocked(s))) cases.push({ type: 'lane-stalled', id: lane, note: `남은 ${rest.length}개 전부 막힘` });
}
const done = Object.values(state).filter((s) => s.status === 'pass').length;
console.log(JSON.stringify({ mode: cases.length ? 'hearing' : 'normal', round: metrics?.round ?? 0, done, total: backlog.length, cases }, null, 1));
