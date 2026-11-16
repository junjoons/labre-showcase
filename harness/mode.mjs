#!/usr/bin/env node
// 하네스 모드 스위치: normal(기본) | throughput(처리량 모드). 처리량 모드는 동시 진행만 늘린다. 슬라이스 게이트는 같다.
// 켜기는 사용자가 요청했을 때만 컨트롤타워가 --confirm-user-request로 실행한다. 끄기는 누구나, 자동 복귀도 끄기만 한다.
// 사용:
//   node harness/mode.mjs status
//   node harness/mode.mjs on --confirm-user-request --by "<누가>" --reason "<왜>" [--wip 3] [--force]
//   (on에 --no-live-budget-trigger를 더하면 live 예산 자동 꺼짐 트리거 없이 켠다)
//   node harness/mode.mjs live-trigger off|on --confirm-user-request --by "<누가>" --reason "<왜>"   # 모드는 그대로, 트리거만
//   node harness/mode.mjs off [--by "<누가>"] [--reason "<왜>"]
//   node harness/mode.mjs check                      # 자동 복귀 판정(라운드 사이마다)
//   node harness/mode.mjs record integration-verify pass|fail [--round N]
//   node harness/mode.mjs record merge|rebase-fix <id> [--round N]
//   node harness/mode.mjs record security-block <id> --round N
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, appendJsonl, readJson, readJsonl, updateJson } from './lock.mjs';

export const DEFAULT_FALLBACK = {
  fiveHourPct: 80,
  projectedFiveHourPct: 95,
  sevenDayPct: 75,
  weeklyPaceMarginPct: 15,
  integrationFailuresInRow: 2,
  rebaseFixPerTen: 3,
  liveBudgetPct: 70,
  securityBlocksPerRound: 2,
  usageStaleMin: 30,
};
// 느슨하게 고칠 수 있는 끝. 이보다 느슨한 값은 이 값으로 줄인다
const CAPS = { fiveHourPct: 85, projectedFiveHourPct: 97, sevenDayPct: 85, weeklyPaceMarginPct: 25, integrationFailuresInRow: 3, rebaseFixPerTen: 5, liveBudgetPct: 80, securityBlocksPerRound: 2, usageStaleMin: 60 };
export const MAX_WIP = 6;
export const DEFAULT_WIP = 3;

const files = (root) => ({
  mode: join(root, 'harness/mode.json'),
  events: join(root, 'harness/mode-events.jsonl'),
  usage: join(root, 'harness/.usage-window.json'),
  history: join(root, 'harness/.usage-window-history.jsonl'),
  budget: join(root, 'harness/live-budget.json'),
});

const NORMAL = { version: 1, mode: 'normal', since: null, by: 'default', reason: '', wip: 1, expiresAt: null, cooldownUntil: null };

const isOff = (v) => v === false || v === 'off';

export function readMode(root = ROOT) {
  const m = { ...NORMAL, ...readJson(files(root).mode, {}) };
  if (m.mode !== 'throughput') m.mode = 'normal';
  m.fallback = { ...DEFAULT_FALLBACK, ...(m.fallback ?? {}) };
  const liveOff = isOff(m.fallback.liveBudgetPct);
  for (const [k, cap] of Object.entries(CAPS)) m.fallback[k] = Math.min(Number(m.fallback[k]) || DEFAULT_FALLBACK[k], cap);
  if (liveOff) m.fallback.liveBudgetPct = false;
  m.wip = m.mode === 'throughput' ? Math.min(Math.max(1, Math.floor(m.wip) || DEFAULT_WIP), MAX_WIP) : 1;
  return m;
}

export const loadInputs = (root = ROOT) => {
  const f = files(root);
  return { events: readJsonl(f.events), usage: readJson(f.usage, null), history: readJsonl(f.history), budget: readJson(f.budget, null) };
};

const minutes = (a, b) => (Date.parse(b) - Date.parse(a)) / 60_000;

/** 자동 복귀 사유를 계산한다. 이벤트 트리거는 이번 처리량 기간(since 이후)만 센다 */
export function evaluate({ mode, events = [], usage, history = [], budget, now = new Date() }) {
  const A = { ...DEFAULT_FALLBACK, ...(mode.fallback ?? {}) };
  const nowIso = now.toISOString();
  const reasons = [];
  const notes = [];
  let weekly = false;

  if (!isOff(A.liveBudgetPct) && budget?.caps && budget?.spent) {
    const pct = Math.max(...Object.keys(budget.caps).map((k) => (budget.caps[k] ? (budget.spent[k] ?? 0) / budget.caps[k] : 0))) * 100;
    if (pct >= A.liveBudgetPct) reasons.push(`live 예산 ${Math.round(pct)}%`);
  }

  if (usage?.at) {
    const age = minutes(usage.at, nowIso);
    if (age > A.usageStaleMin) notes.push(`사용률 값이 ${Math.round(age)}분 전 것이라 판정에서 뺐다`);
    else {
      const five = usage.fiveHour;
      const seven = usage.sevenDay;
      if (five?.pct != null) {
        if (five.pct >= A.fiveHourPct) reasons.push(`5시간 ${five.pct}%`);
        else if (five.resetsAt) {
          const past = history.findLast((h) => h.fiveHour?.pct != null && h.fiveHour.resetsAt === five.resetsAt && minutes(h.at, usage.at) >= 20);
          if (past && five.pct > past.fiveHour.pct) {
            const slope = (five.pct - past.fiveHour.pct) / minutes(past.at, usage.at);
            const projected = five.pct + slope * Math.max(0, minutes(nowIso, five.resetsAt));
            if (projected >= A.projectedFiveHourPct) reasons.push(`5시간 리셋 시점 예측 ${Math.round(projected)}%`);
          }
        }
      }
      if (seven?.pct != null) {
        if (seven.pct >= A.sevenDayPct) {
          reasons.push(`주간 ${seven.pct}%`);
          weekly = true;
        } else if (seven.resetsAt) {
          const elapsed = 100 * (1 - minutes(nowIso, seven.resetsAt) / (7 * 24 * 60));
          if (seven.pct > elapsed + A.weeklyPaceMarginPct) {
            reasons.push(`주간 페이스 초과 ${seven.pct}% > 경과 ${Math.round(elapsed)}% + ${A.weeklyPaceMarginPct}`);
            weekly = true;
          }
        }
      }
    }
  } else notes.push('사용률 파일 없음(statusline 미설정): 5시간·주간 트리거는 꺼져 있다');

  const since = mode.since ?? nowIso;
  const mine = events.filter((e) => e.t >= since);
  const iv = mine.filter((e) => e.kind === 'integration_verify');
  let row = 0;
  for (let i = iv.length - 1; i >= 0 && iv[i].ok === false; i--) row++;
  if (row >= A.integrationFailuresInRow) reasons.push(`통합 verify 연속 실패 ${row}`);
  const merges = mine.filter((e) => e.kind === 'merge').slice(-10);
  const fixes = merges.filter((e) => e.fix).length;
  if (fixes >= A.rebaseFixPerTen) reasons.push(`rebase·merge 수정 ${fixes}/${merges.length}`);
  const blocks = {};
  for (const e of mine.filter((x) => x.kind === 'security_block')) blocks[e.round ?? '?'] = (blocks[e.round ?? '?'] ?? 0) + 1;
  for (const [r, n] of Object.entries(blocks)) if (n >= A.securityBlocksPerRound) reasons.push(`라운드 ${r} 보안 BLOCK ${n}회`);

  if (mode.expiresAt && nowIso >= mode.expiresAt) reasons.push('만료(켤 때의 5시간 창이 리셋됨)');

  const fresh = usage?.at && minutes(usage.at, nowIso) <= A.usageStaleMin;
  const cooldownUntil = weekly ? usage.sevenDay.resetsAt ?? null : fresh ? usage.fiveHour?.resetsAt ?? null : null;
  return { reasons, notes, cooldownUntil };
}

function write(root, next, prev) {
  const last = prev ? { mode: prev.mode, since: prev.since, by: prev.by, reason: prev.reason } : undefined;
  return updateJson('mode', files(root).mode, () => ({ ...next, last }), { root });
}

export function turnOn(root = ROOT, { confirm, by, reason, wip = DEFAULT_WIP, force = false, liveBudgetTrigger = true, now = new Date() } = {}) {
  if (!confirm) throw new Error('처리량 모드는 사용자가 요청했을 때만 켠다: --confirm-user-request가 필요하다');
  if (!by || !String(by).trim()) throw new Error('--by "<누가 요청했나>"가 필요하다');
  if (!reason || !String(reason).trim()) throw new Error('--reason "<왜>"가 필요하다');
  const prev = readMode(root);
  const nowIso = now.toISOString();
  if (prev.cooldownUntil && nowIso < prev.cooldownUntil && !force) throw new Error(`자동 복귀 cooldown 중(${prev.cooldownUntil}까지, 사유: ${prev.reason}). 사용자가 다시 요청하면 --force`);
  const inputs = loadInputs(root);
  const probe = evaluate({ ...inputs, mode: { ...prev, mode: 'throughput', since: nowIso, expiresAt: null }, now });
  if (probe.reasons.length) throw new Error(`지금 켜면 바로 복귀한다: ${probe.reasons.join(', ')}`);
  const fresh = inputs.usage?.at && minutes(inputs.usage.at, nowIso) <= prev.fallback.usageStaleMin;
  return write(root, {
    version: 1,
    mode: 'throughput',
    since: nowIso,
    by: String(by).trim(),
    reason: String(reason).trim(),
    wip: Math.min(Math.max(1, Math.floor(Number(wip)) || DEFAULT_WIP), MAX_WIP),
    expiresAt: fresh ? inputs.usage.fiveHour?.resetsAt ?? null : null,
    cooldownUntil: null,
    fallback: liveBudgetTrigger ? prev.fallback : { ...prev.fallback, liveBudgetPct: false },
  }, prev);
}

/** 모드는 그대로 두고 live 예산 자동 꺼짐 트리거만 끄거나(false) 기본값으로 되켠다. 누가·왜를 mode-events에 남긴다 */
export function setLiveBudgetTrigger(root = ROOT, { confirm, enabled, by, reason, now = new Date() } = {}) {
  if (!confirm) throw new Error('사용자가 요청했을 때만 바꾼다: --confirm-user-request가 필요하다');
  if (!by || !String(by).trim()) throw new Error('--by "<누가 요청했나>"가 필요하다');
  if (!reason || !String(reason).trim()) throw new Error('--reason "<왜>"가 필요하다');
  const next = updateJson('mode', files(root).mode, (cur) => ({ ...cur, fallback: { ...(cur.fallback ?? {}), liveBudgetPct: enabled ? DEFAULT_FALLBACK.liveBudgetPct : false } }), { root });
  record(root, { kind: 'live_budget_trigger', enabled: !!enabled, by: String(by).trim(), reason: String(reason).trim() }, { now });
  return next;
}

export function turnOff(root = ROOT, { by = 'control-tower', reason = '', cooldownUntil = null, now = new Date() } = {}) {
  const prev = readMode(root);
  return write(root, { ...NORMAL, since: now.toISOString(), by, reason, cooldownUntil, fallback: prev.fallback }, prev);
}

/** 처리량 모드에서 트리거가 걸리면 normal로 내린다 */
export function check(root = ROOT, { now = new Date() } = {}) {
  const mode = readMode(root);
  const res = evaluate({ ...loadInputs(root), mode, now });
  if (mode.mode !== 'throughput' || !res.reasons.length) return { changed: false, mode: mode.mode, ...res };
  turnOff(root, { by: 'auto', reason: res.reasons.join(', '), cooldownUntil: res.cooldownUntil, now });
  return { changed: true, mode: 'normal', ...res };
}

export function record(root = ROOT, entry, { now = new Date() } = {}) {
  appendJsonl('mode-events', files(root).events, { t: now.toISOString(), ...entry }, { root });
}

export function statusLine(root = ROOT, now = new Date()) {
  const m = readMode(root);
  const { usage } = loadInputs(root);
  const res = evaluate({ ...loadInputs(root), mode: m, now });
  const u = usage?.at ? `5h ${usage.fiveHour?.pct ?? '-'}% · 7d ${usage.sevenDay?.pct ?? '-'}% (${Math.round(minutes(usage.at, now.toISOString()))}분 전)` : '사용률 없음';
  const head = m.mode === 'throughput'
    ? `mode throughput · wip ${m.wip} · ${m.since} · by ${m.by} · ${m.reason}${m.expiresAt ? ` · 만료 ${m.expiresAt}` : ''}`
    : `mode normal${m.by === 'auto' ? ` · 자동 복귀: ${m.reason}` : ''}${m.cooldownUntil ? ` · cooldown ${m.cooldownUntil}까지` : ''}`;
  const liveNote = isOff(m.fallback.liveBudgetPct) ? ' · live 예산 트리거 꺼짐' : '';
  const trig = m.mode === 'throughput' ? ` · 트리거: ${res.reasons.join(', ') || '없음'}` : '';
  return `${head} · ${u}${liveNote}${trig}${res.notes.length ? `\n참고: ${res.notes.join(' / ')}` : ''}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.env.LABRE_HARNESS_ROOT ?? ROOT;
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const cmd = argv[0];
  try {
    if (cmd === 'status' || !cmd) console.log(statusLine(root));
    else if (cmd === 'on') {
      const m = turnOn(root, { confirm: argv.includes('--confirm-user-request'), by: arg('--by'), reason: arg('--reason'), wip: arg('--wip') ?? DEFAULT_WIP, force: argv.includes('--force'), liveBudgetTrigger: !argv.includes('--no-live-budget-trigger') });
      console.log(`처리량 모드 켬: wip ${m.wip}, by ${m.by}. 다음 라운드(round.mjs compile)부터 적용. 게이트는 normal과 같다.`);
    } else if (cmd === 'live-trigger' && ['on', 'off'].includes(argv[1])) {
      setLiveBudgetTrigger(root, { confirm: argv.includes('--confirm-user-request'), enabled: argv[1] === 'on', by: arg('--by'), reason: arg('--reason') });
      console.log(`live 예산 트리거 ${argv[1] === 'on' ? '켬(70%)' : '끔'}. 모드(throughput·wip·since)는 그대로.`);
    } else if (cmd === 'off') {
      turnOff(root, { by: arg('--by') ?? 'control-tower', reason: arg('--reason') ?? '' });
      console.log('normal 모드. 다음 라운드부터 적용. 진행 중 슬라이스는 그대로 마친다.');
    } else if (cmd === 'check') {
      const r = check(root);
      if (r.changed) console.log(`처리량 모드 자동 해제: ${r.reasons.join(', ')}. 다음 라운드부터 normal.`);
      else console.log(`${r.mode}${r.mode === 'throughput' ? ' 유지' : ''}${r.notes.length ? ` (참고: ${r.notes.join(' / ')})` : ''}`);
    } else if (cmd === 'record') {
      const [, kind, x] = argv;
      const round = arg('--round') ? Number(arg('--round')) : undefined;
      if (kind === 'integration-verify' && ['pass', 'fail'].includes(x)) record(root, { kind: 'integration_verify', ok: x === 'pass', round });
      else if ((kind === 'merge' || kind === 'rebase-fix') && x) record(root, { kind: 'merge', id: x, fix: kind === 'rebase-fix', round });
      else if (kind === 'security-block' && x && round) record(root, { kind: 'security_block', id: x, round });
      else { console.error('사용법: record integration-verify pass|fail | merge <id> | rebase-fix <id> | security-block <id> --round N'); process.exit(2); }
      console.log('기록함');
    } else { console.error('사용법: mode.mjs status|on|off|check|record|live-trigger on|off'); process.exit(2); }
  } catch (e) {
    console.error(`거부: ${e.message}`);
    process.exit(1);
  }
}
