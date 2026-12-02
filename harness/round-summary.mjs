#!/usr/bin/env node
// 관리자 호출 모드를 정한다. 사건이 있으면 심리 모드(opus/high), 없으면 평시 모드(sonnet/low).
import { existsSync, readFileSync } from 'node:fs';
import { readJsonl } from './lock.mjs';
import { rulingCount, superseded } from './scope.mjs';
import { reviewDue, timingFile } from './timing.mjs';
import { MODELS, disabledOf, neonSummary, readConfig as neonConfig, readLadder } from './neon.mjs';
const url = (p) => new URL(p, import.meta.url);
const read = (u, d) => (existsSync(u) ? readFileSync(u, 'utf8') : d);
const backlog = JSON.parse(readFileSync(url('backlog.json'), 'utf8'));
const state = JSON.parse(read(url('state.json'), '{}'));
const last = read(url('metrics.jsonl'), '').split('\n').filter(Boolean).at(-1);
const metrics = last ? JSON.parse(last) : null;

const cases = [];
for (const [id, s] of Object.entries(state)) {
  // 막힐 때 세어 둔 판결 수(done.mjs)보다 늘지 않았으면 이 차단을 다룬 판결이 없다. 판결 뒤 재발도 사건이다.
  if (s.status === 'blocked' && rulingCount(id) <= (s.rulings ?? 0)) cases.push({ type: s.rulings ? 'blocked-after-ruling' : 'blocked', id, note: s.note });
}
for (const [id, s] of Object.entries(metrics?.slices ?? {})) {
  // 첫 실패 뒤 고치고 통과하는 것은 정상이다. 빌더 재시도 한도(2회)를 다 쓸 만큼 실패해야 사건이다.
  if ((s.verifyFails ?? 0) >= 3 && state[id]?.status !== 'blocked') cases.push({ type: 'repeated-failure', id, note: `verify 실패 ${s.verifyFails}회` });
}
// 남은 슬라이스가 있는데 막힌 조상 때문에 아무것도 못 하는 레인
const open = backlog.filter((s) => !superseded(s) && (!state[s.id] || state[s.id].status === 'blocked'));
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
// risk high인데 보안 리뷰 표시(review_end)가 없는 pass. 라운드 밖 빌더(D-55·D-61·D-63)는 리뷰가 자동으로 안 붙는다(R-011). 호출자가 리뷰를 돌린다
const due = reviewDue(readJsonl(timingFile()));
// Neon·[보조 모델 연동 세부 가림] Claude 빌더(모델별 neon, ag-sonnet, ag-opus): 이 라운드의 카드 수·첫 시도 통과율·폴백·실패 이유·사다리 단계·꺼짐(관리자가 neon-lessons·ag-lessons를 넣고 뺄 근거)
const round = metrics?.round ?? 0;
const neonMetrics = readJsonl(new URL('neon-metrics.jsonl', import.meta.url));
const neonCfg = neonConfig();
const neon = Object.fromEntries(MODELS.map((model) => [model, neonSummary({ metrics: neonMetrics, round, ladder: readLadder(undefined, model), cfg: { disabled: disabledOf(neonCfg, model) }, model })]));
console.log(JSON.stringify({ mode: cases.length ? 'hearing' : 'normal', round, done, total: backlog.length, cases, reviewDue: due, neon }, null, 1));
