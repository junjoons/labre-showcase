#!/usr/bin/env node
// deps가 충족된 슬라이스를 레인별로 묶어 출력한다.
import { existsSync, readFileSync } from 'node:fs';
import { activeClaims, readClaims, superseded } from './scope.mjs';
const url = (p) => new URL(p, import.meta.url);
const backlog = JSON.parse(readFileSync(url('backlog.json'), 'utf8'));
const state = existsSync(url('state.json')) ? JSON.parse(readFileSync(url('state.json'), 'utf8')) : {};
const m = process.argv.indexOf('--milestone');
const milestone = m > 0 ? process.argv[m + 1] : null;

// 다른 라운드가 진행 중인 슬라이스(claims.json)는 뺀다. 두 Workflow가 같은 카드를 집지 않게 한다
const inFlight = activeClaims(readClaims(), state);
const lanes = {};
for (const s of backlog) {
  if (superseded(s) || state[s.id] || inFlight[s.id] || (milestone && s.milestone !== milestone)) continue;
  if (!s.deps.every((d) => state[d]?.status === 'pass')) continue;
  const { id, model, effort, risk, lane } = s;
  (lanes[lane] ??= []).push({ id, model, effort, risk, lane });
}
// 접힌 카드를 deps로 가진 카드는 영영 준비되지 않으니 알린다(stderr라 JSON 출력은 그대로)
const folded = new Set(backlog.filter(superseded).map((s) => s.id));
for (const s of backlog) {
  const hit = s.deps.filter((d) => folded.has(d));
  if (!state[s.id] && hit.length) console.error(`경고: ${s.id}는 대체됨 카드(${hit.join(', ')})에 의존해 준비되지 않는다. deps를 고쳐야 한다`);
}
console.log(JSON.stringify(lanes, null, 1));
