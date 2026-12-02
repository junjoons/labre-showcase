#!/usr/bin/env node
// 라운드 준비와 마무리. Workflow 스크립트는 파일을 못 읽으므로 메인 세션이 이 출력(JSON)을 args로 넘긴다.
// 사용:
//   node harness/round.mjs compile --round N [--ids A,B | --from-queue] [--per-lane K]   → Workflow args JSON
//   node harness/round.mjs finish --round N --result '<Workflow 반환 JSON>' [--journal <Workflow journal.jsonl>]   (없으면 라운드 시작 뒤 journal을 찾는다)
//   node harness/round.mjs integration-verify --round N <id...>   (처리량 모드 라운드 끝 통합 확인)
//   node harness/round.mjs release --round N | <id...>
//   node harness/round.mjs queue add <id...> | remove <id...> | show
// compile은 모드 자동 복귀 판정(mode.mjs check)을 먼저 하고, 진행 중 슬라이스 표(claims.json)를 써서
// 동시에 도는 다른 라운드와 같은 카드·같은 레인 패키지를 잡지 않게 한다.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, readJson, readJsonl, updateJson, withLock, writeAtomic } from './lock.mjs';
import { isAgyModel, readConfig, readLadder, reviewDue } from './neon.mjs';
import { check, readMode, record } from './mode.mjs';
import { LANE_DIRS, activeClaims, claimsPath, isPackageKey, packageDirs, sliceKeys, superseded } from './scope.mjs';
import { onIntegration, onRoundFinish, onRoundStart } from './dash.mjs';
import { mark } from './timing.mjs';
import { recordUsage as defaultRecordUsage } from './usage.mjs';

const queuePath = (root) => join(root, 'harness/queue.json');
const EXCLUSIVE = ['pnpm-lock.yaml']; // README: lockfile 슬라이스는 다른 레인과 동시에 돌리지 않는다

// 이 키가 패키지 하나가 아니라 레인 디렉터리 전체를 덮는가(services/, packages/, '')
const wide = (lane, k) => !isPackageKey(k) && LANE_DIRS[lane].some((d) => `${d}/`.startsWith(k));
const owned = (lane, k) => isPackageKey(k) && LANE_DIRS[lane].some((d) => k === d || k.startsWith(`${d}/`));

/** 순수 계획. 무엇을 이번 라운드에 넣고 어떤 하위 레인으로 묶을지 정한다 */
export function planRound({ backlog, state, claims, queue, mode, ids, perLane = Infinity, pkgs, round, now = new Date() }) {
  const byId = new Map(backlog.map((s) => [s.id, s]));
  const active = activeClaims(claims, state, now.getTime());
  const explicit = Boolean(ids?.length || queue);
  const candidates = ids?.length ? ids : queue ? Object.values(queue.lanes ?? {}).flat() : backlog.filter((s) => !state[s.id]).map((s) => s.id);
  const throughput = mode.mode === 'throughput';
  const selected = [];
  const deferred = [];
  const keysOf = new Map();
  const defer = (id, why) => deferred.push({ id, why });
  // deps가 뒤에 나온 카드에 있으면 다음 패스에서 다시 본다(큐는 레인별이라 순서가 섞인다)
  let todo = [...new Set(candidates)];
  for (let progress = true; progress && todo.length; ) {
    progress = false;
    const retry = [];
    for (const id of todo) {
      const s = byId.get(id);
      if (!s) { defer(id, '없는 슬라이스'); continue; }
      if (superseded(s)) { if (explicit) defer(id, '대체됨'); continue; }
      if (state[id]?.status === 'pass') { defer(id, '이미 pass'); continue; }
      if (state[id]?.status === 'blocked' && !explicit) continue;
      if (active[id]) { defer(id, `진행 중: 라운드 ${active[id].round}`); continue; }
      const waiting = s.deps.filter((d) => state[d]?.status !== 'pass' && !selected.some((x) => x.id === d));
      if (waiting.length) { retry.push(id); continue; }
      if (selected.some((x) => x.exclusive)) { defer(id, 'lockfile 슬라이스가 단독으로 돈다'); continue; }
      const exclusive = s.paths.some((p) => EXCLUSIVE.includes(p));
      if (exclusive && (selected.length || Object.keys(active).length)) { defer(id, 'lockfile 슬라이스라 단독으로만 돈다'); continue; }
      const keys = sliceKeys(s, pkgs);
      const busy = Object.entries(active).filter(([, c]) => c.lane === s.lane).find(([, c]) => {
        if (!throughput || !c.dirs) return true; // normal은 레인 단위로 피한다
        return keys.some((k) => wide(s.lane, k)) || keys.some((k) => (c.keys ?? c.dirs).includes(k));
      });
      if (busy) { defer(id, `레인 사용 중: ${busy[0]}(라운드 ${busy[1].round})`); continue; }
      if (!ids?.length && selected.filter((x) => x.s.lane === s.lane).length >= perLane) continue;
      keysOf.set(id, keys);
      selected.push({ id, s, exclusive });
      progress = true;
    }
    todo = retry;
  }
  if (explicit) for (const id of todo) defer(id, `deps 미완료: ${byId.get(id).deps.filter((d) => state[d]?.status !== 'pass' && !selected.some((x) => x.id === d)).join(', ')}`);

  // 하위 레인: 레인 안에서 키를 공유하는 슬라이스를 union-find로 묶는다. normal은 레인 하나가 그룹 하나다
  const parent = new Map(selected.map((x) => [x.id, x.id]));
  const find = (a) => (parent.get(a) === a ? a : find(parent.get(a)));
  const join2 = (a, b) => parent.set(find(a), find(b));
  for (const lane of new Set(selected.map((x) => x.s.lane))) {
    const list = selected.filter((x) => x.s.lane === lane);
    for (let i = 1; i < list.length; i++) {
      for (let j = 0; j < i; j++) {
        const [a, b] = [keysOf.get(list[i].id), keysOf.get(list[j].id)];
        const anyWide = a.some((k) => wide(lane, k)) || b.some((k) => wide(lane, k));
        if (!throughput || anyWide || a.some((k) => b.includes(k))) join2(list[i].id, list[j].id);
      }
    }
  }
  const roots = {};
  const out = [];
  const newClaims = {};
  const at = now.toISOString();
  for (const { id, s } of selected) {
    const r = find(id);
    const members = selected.filter((x) => find(x.id) === r);
    const laneRoots = [...new Set(selected.filter((x) => x.s.lane === s.lane).map((x) => find(x.id)))];
    roots[r] ??= laneRoots.length > 1 ? `${s.lane}.${laneRoots.indexOf(r) + 1}` : s.lane;
    const keys = [...new Set(members.flatMap((x) => keysOf.get(x.id)))];
    const dirs = !throughput || keys.some((k) => wide(s.lane, k)) ? null : keys.filter((k) => owned(s.lane, k)).sort();
    out.push({ id, lane: s.lane, deps: s.deps, model: s.model, effort: s.effort, risk: s.risk, group: roots[r] });
    newClaims[id] = { lane: s.lane, group: roots[r], dirs, keys: keysOf.get(id), round, at };
  }
  return { slices: out, deferred, claims: newClaims };
}

const byId = (backlog, id) => backlog.find((c) => c.id === id);

export function compile(root = ROOT, { round, ids, fromQueue = false, perLane, now = new Date(), pkgs } = {}) {
  if (!Number.isInteger(round) || round < 1) throw new Error('--round N이 필요하다');
  const notes = [];
  const fell = check(root, { now });
  if (fell.changed) notes.push(`처리량 모드 자동 해제: ${fell.reasons.join(', ')}`);
  const mode = readMode(root);
  pkgs ??= packageDirs(root);
  const backlog = readJson(join(root, 'harness/backlog.json'), []);
  const plan = withLock('claims', () => {
    const state = readJson(join(root, 'harness/state.json'), {});
    const claims = readJson(claimsPath(root), {});
    const queue = fromQueue ? readJson(queuePath(root), { lanes: {} }) : null;
    const p = planRound({ backlog, state, claims, queue, mode, ids, perLane, pkgs, round, now });
    const live = activeClaims(claims, state, now.getTime());
    writeAtomic(claimsPath(root), JSON.stringify({ ...live, ...p.claims }, null, 1) + '\n');
    return p;
  }, { root });
  const taken = new Set(plan.slices.map((s) => s.id));
  if (fromQueue && taken.size) updateJson('queue', queuePath(root), (q) => ({ lanes: Object.fromEntries(Object.entries(q.lanes ?? {}).map(([l, list]) => [l, list.filter((x) => !taken.has(x))])), updatedAt: now.toISOString() }), { root, fallback: { lanes: {} } });
  mark('-', 'round_start', { round, ids: [...taken], mode: mode.mode, wip: mode.wip }, { root, now });
  onRoundStart(round, [...taken], { root });
  // D-309: neon·ag-* 카드는 검수 표본 여부(review)를 컴파일 때 정한다
  const cfg = readConfig(root);
  const metrics = readJsonl(join(root, 'harness/neon-metrics.jsonl'));
  const slices = plan.slices.map((s) => (isAgyModel(s.model) ? { ...s, review: reviewDue({ card: byId(backlog, s.id), ladder: readLadder(root, s.model), metrics, cfg }).review } : s));
  return { round, mode: mode.mode, wip: mode.wip, slices, deferred: plan.deferred, notes };
}

export function release(root = ROOT, { round, ids } = {}) {
  let n = 0;
  updateJson('claims', claimsPath(root), (c) => {
    const next = {};
    for (const [id, v] of Object.entries(c)) {
      if ((round != null && v.round === round) || ids?.includes(id)) n++;
      else next[id] = v;
    }
    return next;
  }, { root });
  return n;
}

export function finish(root = ROOT, { round, result = {}, now = new Date(), journal, recordUsage = defaultRecordUsage } = {}) {
  const lines = [];
  for (const id of result.securityBlocks ?? []) record(root, { kind: 'security_block', id, round }, { now });
  if (result.securityBlocks?.length) lines.push(`보안 BLOCK ${result.securityBlocks.length}건 기록`);
  lines.push(`claim ${release(root, { round })}개 해제`);
  mark('-', 'round_end', { round }, { root, now });
  const c = check(root, { now });
  lines.push(c.changed ? `처리량 모드 자동 해제: ${c.reasons.join(', ')}. 다음 라운드부터 normal.` : `모드 ${c.mode}`);
  lines.push(...onRoundFinish(round, result, { root, journal })); // 에이전트 시작·끝은 여기서 몰아 보낸다(Workflow 스크립트는 셸을 못 부른다)
  try {
    recordUsage({ root, round, now });
    lines.push('usage 기록함');
  } catch (e) {
    lines.push(`usage 기록 건너뜀: ${e?.code || e?.message || 'ERROR'}`);
  }
  return lines;
}

const defaultVerify = (root) => (id) => {
  const r = spawnSync(process.execPath, [join(root, 'harness/verify.mjs'), id], { cwd: root, encoding: 'utf8', env: { ...process.env, LABRE_TIMING_PHASE: 'integration_verify' } });
  return { ok: r.status === 0, text: (r.stdout + r.stderr).trim() };
};

/** 라운드 끝의 통합 확인: 합쳐진 트리에서 각 pass 슬라이스의 verify를 다시 돌린다(처리량 모드에 추가되는 게이트) */
export function integrationVerify(root = ROOT, { round, ids, runVerify = defaultVerify(root), now = new Date() } = {}) {
  const failed = [];
  const shown = [];
  for (const id of ids) {
    const r = runVerify(id);
    record(root, { kind: 'merge', id, fix: !r.ok, round }, { now });
    if (!r.ok) {
      failed.push(id);
      shown.push(...r.text.split('\n').slice(0, 8));
    }
  }
  record(root, { kind: 'integration_verify', ok: !failed.length, round, failed }, { now });
  onIntegration(round, !failed.length, failed, { root });
  return { ok: !failed.length, failed, text: failed.length ? `FAIL 통합 ${failed.join(' ')}\n${shown.slice(0, 38).join('\n')}` : `PASS 통합 ${ids.join(' ')}` };
}

export function queueAdd(root = ROOT, ids) {
  const backlog = readJson(join(root, 'harness/backlog.json'), []);
  const state = readJson(join(root, 'harness/state.json'), {});
  return updateJson('queue', queuePath(root), (q) => {
    const lanes = q.lanes ?? {};
    for (const id of ids) {
      const s = backlog.find((x) => x.id === id);
      if (!s) throw new Error(`없는 슬라이스: ${id}`);
      if (state[id]?.status === 'pass') throw new Error(`이미 pass: ${id}`);
      if (!(lanes[s.lane] ??= []).includes(id)) lanes[s.lane].push(id);
    }
    return { lanes, updatedAt: new Date().toISOString() };
  }, { root, fallback: { lanes: {} } });
}

export const queueRemove = (root = ROOT, ids) => updateJson('queue', queuePath(root), (q) => ({ lanes: Object.fromEntries(Object.entries(q.lanes ?? {}).map(([l, list]) => [l, list.filter((x) => !ids.includes(x))])), updatedAt: new Date().toISOString() }), { root, fallback: { lanes: {} } });

export function queueShow(root = ROOT, now = new Date()) {
  const q = readJson(queuePath(root), { lanes: {} });
  const state = readJson(join(root, 'harness/state.json'), {});
  const backlog = readJson(join(root, 'harness/backlog.json'), []);
  const active = activeClaims(readJson(claimsPath(root), {}), state, now.getTime());
  const status = (id) => {
    if (active[id]) return `진행 중 r${active[id].round}`;
    const s = backlog.find((x) => x.id === id);
    const wait = (s?.deps ?? []).filter((d) => state[d]?.status !== 'pass');
    return wait.length ? `대기 ${wait.join(',')}` : 'ready';
  };
  const lines = Object.entries(q.lanes ?? {}).filter(([, l]) => l.length).map(([lane, list]) => `${lane}: ${list.map((id) => `${id} (${status(id)})`).join(', ')}`);
  return lines.join('\n') || '큐 비어 있음';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.env.LABRE_HARNESS_ROOT ?? ROOT;
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const round = arg('--round') ? Number(arg('--round')) : undefined;
  const flagVals = new Set(['--round', '--ids', '--per-lane', '--result', '--journal'].map(arg));
  const rest = argv.slice(1).filter((a) => !a.startsWith('--') && !flagVals.has(a));
  try {
    switch (argv[0]) {
      case 'compile': {
        const out = compile(root, { round, ids: arg('--ids')?.split(',').filter(Boolean), fromQueue: argv.includes('--from-queue'), perLane: arg('--per-lane') ? Number(arg('--per-lane')) : undefined });
        for (const n of out.notes) console.error(n);
        for (const d of out.deferred) console.error(`미룸 ${d.id}: ${d.why}`);
        console.log(JSON.stringify({ round: out.round, mode: out.mode, wip: out.wip, slices: out.slices }));
        break;
      }
      case 'finish': {
        const result = arg('--result') ? JSON.parse(arg('--result')) : {};
        console.log(finish(root, { round, result, journal: arg('--journal') }).join('\n'));
        break;
      }
      case 'integration-verify': {
        const r = integrationVerify(root, { round, ids: rest });
        console.log(r.text);
        process.exit(r.ok ? 0 : 1);
        break;
      }
      case 'release':
        console.log(`claim ${release(root, { round, ids: rest })}개 해제`);
        break;
      case 'queue': {
        const [sub, ...ids] = rest;
        if (sub === 'add') queueAdd(root, ids);
        else if (sub === 'remove') queueRemove(root, ids);
        else if (sub && sub !== 'show') throw new Error('queue add|remove|show');
        console.log(queueShow(root));
        break;
      }
      default:
        console.error('사용법: round.mjs compile|finish|integration-verify|release|queue');
        process.exit(2);
    }
  } catch (e) {
    console.error(`거부: ${e.message}`);
    process.exit(1);
  }
}
