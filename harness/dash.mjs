#!/usr/bin/env node
// 개발 대시보드(devdash)에 하네스 진행을 알리는 얇은 층. 요구 원문: devdash 저장소 docs/integration/labre-control-tower.md 3-1·3-2·3-3·3-8.
// - 명령 파일(~/.devdash/bin/devdash)이 없거나 꺼져 있으면 조용히 건너뛴다. 토큰·주소는 그 명령이 스스로 읽는다.
// - 실패하거나 느려도 하네스를 막지 않는다: 짧은 시간 제한, 결과 무시, 종료 코드 3(걸러 내기)만 한 줄 경고.
// - 보내는 필드는 허용 목록뿐이다: 카드 id, epic, plain(쉬운 말 제목), 상태, risk, 단계, 정해진 한 줄 결과, 짧은 커밋 해시,
//   라운드 번호, 에이전트 키·역할·모델. 카드 원 제목, acceptance, paths, 오류 본문, 빌더 note는 싣지 않는다.
// 켜고 끄기: harness/dash.json {"mode":"off"|"dry"|"on"}. 환경 변수 LABRE_DASH=0이 늘 이기고(시험·CI), node --test 안과 CI에서는 꺼진다.
// 사용(컨트롤타워가 손으로, 라운드 밖 작업):
//   node harness/dash.mjs job start --id job-research-x-1126 --kind research|build|server|eval|design|other --title "쉬운 말" [--epic chat] --host mac|server|cloud [--dry-run]
//   node harness/dash.mjs job end --id job-research-x-1126 --status ok|failed [--result "한 줄"] [--dry-run]
//   node harness/dash.mjs check     모든 호출 모양을 --dry-run으로 실제 명령에 한 번씩 돌려 걸러 내기를 통과하는지 본다(보내지 않음)
import { execFileSync, spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, readJson, readJsonl } from './lock.mjs';
// done.mjs가 이 파일을 정적으로 가져오므로 claude-dirs.mjs는 정적 의존으로 두지 않는다(done 시험이 하네스 일부만 복사해 돌린다). 없으면 기존 위치 하나만 본다
const { projectsDirs } = await import('./claude-dirs.mjs').catch((e) => {
  if (e?.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  return { projectsDirs: () => [join(homedir(), '.claude/projects')] };
});

export const PROJECT = 'labre';
export const EPICS = ['chat', 'notify', 'ui', 'rec', 'web', 'vault', 'ops', 'test', 'repo'];
export const DEFAULT_BIN = join(homedir(), '.devdash/bin/devdash');
export const TIMEOUT_MS = 4000;
export const JOB_KINDS = ['research', 'build', 'server', 'eval', 'design', 'other'];
export const JOB_HOSTS = ['mac', 'server', 'cloud'];

// 한 줄 결과는 하네스가 가진 짧은 상태 말뿐이다. 빌더 note는 내부 정보와 영문이 섞여 싣지 않는다
export const RESULT = {
  pass: '통과',
  blocked: '막힘',
  verifyFail: '검증 실패',
  reviewOk: '보안 리뷰 통과',
  reviewBlock: '보안 리뷰에서 막힘',
  integOk: '통합 확인 통과',
  integFail: '통합 확인 실패',
  agentError: '에이전트 오류',
  reviewEnded: '끝남',
};

// timing.jsonl 단계 → 대시보드 카드 단계. card_created·done은 등록·끝 호출이 따로 맡는다
export const PHASES = { builder_start: 'build', verify: 'verify', review_required: 'review', review_start: 'review', fix_start: 'fix', integration_verify: 'integrate' };

const FLAGS = new Set(['--project', '--epic', '--title', '--status', '--risk', '--sensitive', '--result', '--commit', '--cards', '--run', '--key', '--card', '--role', '--model', '--ok', '--failed', '--kind', '--level', '--id', '--host', '--name', '--sub', '--value', '--cap', '--unit', '--money', '--dry-run']);
const AGENT_FIELDS = new Set(['key', 'run_id', 'status', 'started_at', 'ended_at', 'card_id', 'role', 'model', 'result_line', 'commit']);
const CARD_ID = /^[A-Z][A-Z0-9]*-\d+$/;
const SHA = /^[0-9a-f]{7,12}$/;

/** off | dry | on. LABRE_DASH=0·시험·CI는 늘 off */
export function dashMode(root = ROOT, env = process.env) {
  if (env.LABRE_DASH === '0' || env.NODE_TEST_CONTEXT || env.CI) return 'off';
  if (env.LABRE_DASH === '1') return 'on';
  if (env.LABRE_DASH === 'dry') return 'dry';
  const m = readJson(join(root, 'harness/dash.json'), {})?.mode;
  return m === 'on' || m === 'dry' ? m : 'off';
}

const defaultRun = (bin, args, { timeout, input }) => {
  const r = spawnSync(bin, args, { timeout, input, stdio: [input == null ? 'ignore' : 'pipe', 'ignore', 'ignore'] });
  return { status: r.status, timedOut: r.error?.code === 'ETIMEDOUT' };
};

/** 허용 목록 밖 플래그나 push 항목 필드가 있으면 그 이름을 돌려준다 */
export function disallowed(args, items = []) {
  const flag = args.find((a) => a.startsWith('--') && !FLAGS.has(a));
  if (flag) return flag;
  for (const it of items) {
    if (it.op !== 'agent.upsert') return `op ${it.op}`;
    const k = Object.keys(it.data ?? {}).find((x) => !AGENT_FIELDS.has(x));
    if (k) return `data.${k}`;
  }
  return null;
}

/** 명령 하나를 부른다. 무엇이 일어나도 던지지 않는다 → skipped | sent | failed | refused */
export function send(args, o = {}) {
  const { root = ROOT, env = process.env, bin = DEFAULT_BIN, run = defaultRun, warn = (m) => console.error(m), items } = o;
  try {
    const mode = o.mode ?? dashMode(root, env);
    if (mode === 'off' || !existsSync(bin)) return 'skipped';
    const bad = disallowed(args, items);
    if (bad) {
      warn(`경고: 대시보드 호출에 허용 목록 밖 ${bad}가 있어 보내지 않았다`);
      return 'refused';
    }
    const input = items ? items.map((x) => JSON.stringify(x)).join('\n') + '\n' : undefined;
    const r = run(bin, mode === 'dry' ? [...args, '--dry-run'] : args, { timeout: TIMEOUT_MS, input });
    if (r?.status === 3) warn(`경고: 대시보드 걸러 내기에 걸려 보내지 않았다(${args.slice(0, 2).join(' ')})`);
    return r?.status === 0 ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}

// ---- 호출 모양(순수) ----

const P = ['--project', PROJECT];
const riskFlags = (card) => (card?.risk === 'high' ? ['--risk', 'high', '--sensitive'] : []);
const epicFlags = (card) => (typeof card?.epic === 'string' && card.epic ? ['--epic', card.epic] : []);
// plain이 없는 카드는 제목을 보내지 않는다(대시보드가 '분류 안 됨'으로 보인다). 원 제목은 절대 보내지 않는다
const plainFlags = (card) => (typeof card?.plain === 'string' && card.plain.trim() ? ['--title', card.plain.trim()] : []);

export const cardUpsertArgs = (card, { status, result } = {}) => ['card', 'upsert', card.id, ...P, ...epicFlags(card), ...plainFlags(card), ...(status ? ['--status', status] : []), ...riskFlags(card), ...(result ? ['--result', result] : [])];
export const cardPhaseArgs = (id, phase) => ['card', 'phase', id, phase, ...P];
export const cardDoneArgs = (card, { result = RESULT.pass, commit } = {}) => ['card', 'done', card.id, ...P, ...riskFlags(card), '--result', result, ...(commit && SHA.test(commit) ? ['--commit', commit] : [])];
export const roundStartArgs = (round, ids) => ['round', 'start', String(round), ...P, '--cards', ids.join(',')];
export const roundEndArgs = (round, ok) => ['round', 'end', String(round), ...P, ok ? '--ok' : '--failed'];
export const integrationArgs = (round, ok, failed = []) => ['event', `라운드 ${round} ${ok ? RESULT.integOk : RESULT.integFail}${!ok && failed.length ? `: ${failed.filter((x) => CARD_ID.test(x)).join(', ')}` : ''}`, ...P, '--kind', 'work', '--level', ok ? 'good' : 'bad'];

export function jobStartArgs({ id, kind, title, epic, host }) {
  if (!id || !/^[\w.-]+$/.test(id)) throw new Error('--id: 영문·숫자·-·_ 로 된 작업 id');
  if (!JOB_KINDS.includes(kind)) throw new Error(`--kind: ${JOB_KINDS.join('|')}`);
  if (!JOB_HOSTS.includes(host)) throw new Error(`--host: ${JOB_HOSTS.join('|')}`);
  if (typeof title !== 'string' || !title.trim() || title.includes('\n')) throw new Error('--title: 쉬운 말 한 줄');
  return ['job', 'start', ...P, '--id', id, '--kind', kind, '--title', title.trim(), ...(epic ? ['--epic', epic] : []), '--host', host];
}

export function jobEndArgs({ id, status, result }) {
  if (!id || !/^[\w.-]+$/.test(id)) throw new Error('--id: 영문·숫자·-·_ 로 된 작업 id');
  if (!['ok', 'failed'].includes(status)) throw new Error('--status: ok|failed');
  if (result != null && (typeof result !== 'string' || result.includes('\n'))) throw new Error('--result: 한 줄');
  return ['job', 'end', ...P, '--id', id, '--status', status, ...(result?.trim() ? ['--result', result.trim()] : [])];
}

/** scripts/live/run.mjs의 MAX_RUNS 상한을 읽는다(유료 실행 횟수 상한의 원본) */
export function runCaps(root = ROOT) {
  try {
    const block = readFileSync(join(root, 'scripts/live/run.mjs'), 'utf8').match(/const MAX_RUNS = \{([\s\S]*?)\};/)?.[1] ?? '';
    return Object.fromEntries([...block.matchAll(/'(live:[\w-]+)':\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  } catch {
    return {};
  }
}

const round2 = (x) => String(Math.round((Number(x) || 0) * 100) / 100);

/** live-budget.json → usage set 호출들(문서 3-8). 돈은 --money. 한도 id·이름은 컨트롤타워가 먼저 손으로 보낸 것(labre:anthropic·kernel·stt)에 맞춰 같은 한도가 둘로 보이지 않게 한다 */
export function usageArgsList(live, caps = {}) {
  const out = [];
  const count = (c) => (live?.runs ?? []).filter((r) => r.command === c).length;
  for (const [id, name, cmd] of [['chat-eval', '품질 측정: 대화', 'live:chat-eval'], ['chat-judge', '품질 측정: 채점', 'live:chat-judge']]) {
    if (Number.isFinite(caps[cmd])) out.push(['usage', 'set', `${PROJECT}:${id}`, '--name', name, '--value', String(count(cmd)), '--cap', String(caps[cmd]), '--unit', 'count']);
  }
  for (const [key, id, name] of [['anthropicUsd', 'anthropic', 'Anthropic API'], ['kernelUsd', 'kernel', 'Kernel 브라우저'], ['sttUsd', 'stt', '받아쓰기(다글로)']]) {
    if (Number.isFinite(live?.caps?.[key])) out.push(['usage', 'set', `${PROJECT}:${id}`, '--name', name, '--sub', '하네스 실연동 장부', '--value', round2(live.spent?.[key]), '--cap', String(live.caps[key]), '--unit', 'USD', '--money']);
  }
  return out;
}

// ---- Workflow journal → 에이전트 목록 ----

// neon 카드의 첫 재시도(+)는 Claude 폴백 sonnet, 그다음(++)은 opus다(round.workflow.js)
const UP = { haiku: 'sonnet', sonnet: 'opus', neon: 'sonnet' };

/** round.workflow.js가 붙이는 label에서 카드·역할·모델을 읽는다. 모르는 label은 내용 없이 other */
export function agentOf(label, byId) {
  const m = String(label ?? '').match(/^(review:|fix:)?([A-Z][A-Z0-9]*-\d+)(\+{1,2})?$/);
  if (label === 'integration-verify') return { role: 'verify', model: 'haiku' };
  if (!m) return { role: 'other' };
  const role = m[1] === 'review:' ? 'review' : m[1] === 'fix:' ? 'fix' : 'builder';
  return { card: m[2], role, model: modelOf(role, byId.get(m[2])?.model, m[3]?.length ?? 0) };
}

/** 역할별 모델: 리뷰·fix는 opus, 통합 확인은 haiku, 빌더는 카드의 model(재시도면 한 단계 위) */
function modelOf(role, cardModel, retry = 0) {
  if (role === 'review' || role === 'fix') return 'opus';
  if (role === 'verify') return 'haiku';
  let m = cardModel;
  for (let i = 0; i < Number(retry); i++) m = UP[m] ?? m;
  return m;
}

/** 실시간 신호와 finish의 몰아 보내기가 같은 에이전트를 가리키는 결정적 key. n은 그 라운드에서 같은 카드·역할의 몇 번째인가 */
export const agentKey = (run, card, role, n) => (card ? `${run}:${card}:${role}:${n}` : `${run}:${role}:${n}`);

function outcome(role, ev) {
  if (ev.type === 'failed') return { status: 'failed', result_line: RESULT.agentError };
  const r = ev.result;
  if (role === 'review') return Array.isArray(r?.severe) && r.severe.length ? { status: 'blocked', result_line: RESULT.reviewBlock } : { status: 'ok', result_line: RESULT.reviewOk };
  if (role === 'verify') return r?.ok ? { status: 'ok', result_line: RESULT.integOk } : { status: 'failed', result_line: RESULT.integFail };
  if (r?.status === 'pass') return { status: 'ok', result_line: RESULT.pass };
  if (r?.status === 'blocked') return { status: 'blocked', result_line: RESULT.blocked };
  return { status: 'failed', result_line: RESULT.agentError };
}

/**
 * journal 줄들 → devdash push 항목(agent.upsert, 에이전트당 하나). 결과 본문·label·note는 싣지 않는다.
 * times(agentId) → {start, end} ISO, commitOf(cardId) → 짧은 해시
 */
export function journalToItems(lines, { round, backlog = [], times = () => ({}), commitOf = () => null, fallbackAt }) {
  const byId = new Map(backlog.map((s) => [s.id, s]));
  const agents = new Map();
  const seen = new Map();
  for (const ev of lines) {
    if (!ev?.agentId || !/^[\w-]+$/.test(ev.agentId)) continue;
    if (ev.type === 'started') {
      const a = agentOf(ev.label, byId);
      const k = `${a.card ?? ''}|${a.role}`;
      seen.set(k, (seen.get(k) ?? 0) + 1);
      agents.set(ev.agentId, { ...a, n: seen.get(k), ev: null });
    }
    else if ((ev.type === 'result' || ev.type === 'failed') && agents.has(ev.agentId)) agents.get(ev.agentId).ev = ev;
  }
  const run = `round-${round}`;
  const items = [];
  for (const [agentId, a] of agents) {
    const t = times(agentId) ?? {};
    const data = { key: agentKey(run, a.card, a.role, a.n), run_id: run, status: 'running', started_at: t.start ?? fallbackAt };
    if (a.card) data.card_id = a.card;
    data.role = a.role;
    if (a.model) data.model = a.model;
    if (a.ev) {
      Object.assign(data, outcome(a.role, a.ev));
      if (t.end ?? fallbackAt) data.ended_at = t.end ?? fallbackAt;
      if (data.status === 'ok' && a.card && (a.role === 'builder' || a.role === 'fix')) {
        const sha = commitOf(a.card);
        if (sha && SHA.test(sha)) data.commit = sha;
      }
    }
    if (!data.started_at) delete data.started_at;
    const at = data.ended_at ?? data.started_at;
    items.push(at ? { op: 'agent.upsert', at, data } : { op: 'agent.upsert', data });
  }
  return items;
}

/** 에이전트 transcript의 첫·마지막 timestamp(파일 끝 64KB만 읽는다) */
export function edgeTimes(file) {
  try {
    const fd = openSync(file, 'r');
    try {
      const size = statSync(file).size;
      const read = (pos, len) => {
        const buf = Buffer.alloc(len);
        readSync(fd, buf, 0, len, pos);
        return buf.toString('utf8');
      };
      const head = read(0, Math.min(size, 16_384));
      const tail = read(Math.max(0, size - 65_536), Math.min(size, 65_536));
      const all = [...tail.matchAll(/"timestamp":"([^"]+)"/g)];
      return { start: head.match(/"timestamp":"([^"]+)"/)?.[1], end: all.at(-1)?.[1] };
    } finally {
      closeSync(fd);
    }
  } catch {
    return {};
  }
}

/** 라운드 시작 뒤에 바뀐 Workflow journal 중 이 라운드 카드를 띄운 가장 새 것. projectsDir를 안 주면 두 계정 폴더(projectsDirs())를 모두 본다 */
export function findJournal({ projectsDir, since, ids }) {
  if (!since || !ids?.length) return null;
  const sinceMs = Date.parse(since);
  const want = new Set(ids);
  let best = null;
  const ls = (d) => { try { return readdirSync(d); } catch { return []; } };
  for (const dir of projectsDir ? [projectsDir] : projectsDirs()) for (const proj of ls(dir)) {
    for (const sess of ls(join(dir, proj))) {
      const wfDir = join(dir, proj, sess, 'subagents/workflows');
      for (const wf of ls(wfDir)) {
        const file = join(wfDir, wf, 'journal.jsonl');
        let mtime;
        try { mtime = statSync(file).mtimeMs; } catch { continue; }
        if (mtime < sinceMs || (best && mtime <= best.mtime)) continue;
        const lines = readJsonl(file);
        if (lines.some((e) => e.type === 'started' && want.has(String(e.label ?? '').replace(/^(review:|fix:)/, '').replace(/\+$/, '')))) best = { file, mtime, lines };
      }
    }
  }
  return best;
}

const gitCommitOf = (root) => (id) => {
  try {
    return execFileSync('git', ['log', '-1', '--format=%h', `--grep=^${id}:`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch {
    return null;
  }
};

// ---- 하네스가 부르는 자리 ----

const backlogOf = (root) => readJson(join(root, 'harness/backlog.json'), []);
const cardOf = (root, id) => backlogOf(root).find((s) => s.id === id) ?? { id };

/** new-card.mjs 등록 → card upsert(queued) */
export const onCardCreated = (card, o = {}) => send(cardUpsertArgs(card, { status: 'queued' }), o);

// 에이전트가 일을 시작한 줄 → 역할. 빌더 재시도도 card --as builder를 다시 불러 builder_start가 또 써진다
const START_ROLE = { builder_start: 'builder', review_start: 'review', fix_start: 'fix', integration_verify: 'verify' };

/** 진행 중인 라운드(round_start가 있고 round_end는 아직 없음)와 그 뒤 timing 줄들. 라운드 밖이면 null */
function liveRound(root) {
  const ev = readJsonl(join(root, 'harness/timing.jsonl'));
  const i = ev.findLastIndex((e) => e.phase === 'round_start');
  if (i < 0 || ev.slice(i).some((e) => e.phase === 'round_end')) return null;
  return { round: ev[i].round, events: ev.slice(i) };
}

export const agentStartArgs = ({ run, key, card, role, model }) => ['agent', 'start', ...P, '--run', run, '--key', key, ...(card ? ['--card', card] : []), '--role', role, ...(model ? ['--model', model] : [])];
export const agentEndArgs = ({ run, key, status, result, commit }) => ['agent', 'end', ...P, '--run', run, '--key', key, '--status', status, '--result', result, ...(commit && SHA.test(commit) ? ['--commit', commit] : [])];

/** timing 줄 하나 → agent start. 실시간에 못 잡는 것(Workflow가 띄운 순간 자체)은 finish가 채운다 */
function agentStartOnPhase(id, phase, o) {
  const role = START_ROLE[phase];
  const root = o.root ?? ROOT;
  if (!role || (o.mode ?? dashMode(root, o.env ?? process.env)) === 'off') return 'skipped';
  const live = liveRound(root);
  if (!live) return 'skipped';
  const n = live.events.filter((e) => e.phase === phase && (role === 'verify' || e.id === id)).length || 1;
  if (role === 'verify' && n > 1) return 'skipped'; // 통합 확인 에이전트는 하나, 카드마다 줄이 써진다
  const run = `round-${live.round}`;
  const card = role === 'verify' ? undefined : id;
  const cardModel = backlogOf(root).find((s) => s.id === id)?.model;
  return send(agentStartArgs({ run, key: agentKey(run, card, role, n), card, role, model: modelOf(role, cardModel, role === 'builder' && n > 1) }), o);
}

/** done.mjs → 지금 도는 빌더·fix 에이전트의 끝. 리뷰는 결과(막힘 여부)를 실시간에 모르므로 finish가 닫는다 */
function agentEndOnDone(id, status, commit, o) {
  const root = o.root ?? ROOT;
  const live = liveRound(root);
  if (!live) return 'skipped';
  const starts = live.events.filter((e) => e.id === id && (e.phase === 'builder_start' || e.phase === 'fix_start'));
  const last = starts.at(-1);
  if (!last) return 'skipped';
  const role = START_ROLE[last.phase];
  const run = `round-${live.round}`;
  const key = agentKey(run, id, role, starts.filter((e) => e.phase === last.phase).length);
  return send(agentEndArgs(status === 'pass' ? { run, key, status: 'ok', result: RESULT.pass, commit } : { run, key, status: 'blocked', result: RESULT.blocked }), o);
}

/** timing 줄 review_end → 그 리뷰 에이전트의 끝(start와 같은 key). 막힘 여부는 모르니 '끝남'만, 결과는 finish가 고친다 */
function agentEndOnReviewEnd(id, o) {
  const root = o.root ?? ROOT;
  if ((o.mode ?? dashMode(root, o.env ?? process.env)) === 'off') return 'skipped';
  const live = liveRound(root);
  if (!live) return 'skipped';
  const n = live.events.filter((e) => e.phase === 'review_start' && e.id === id).length;
  if (!n) return 'skipped';
  const run = `round-${live.round}`;
  return send(agentEndArgs({ run, key: agentKey(run, id, 'review', n), status: 'ok', result: RESULT.reviewEnded }), o);
}

/** timing.mjs mark → (에이전트 시작) → card phase. 단계가 아닌 줄(round_start 등)은 건너뛴다. 망루는 agent 변화로 큰 일을 다시 묶지 않아 agent를 먼저 보낸다 */
export function onPhase(id, phase, o = {}) {
  if (!CARD_ID.test(String(id))) return 'skipped';
  if (phase === 'review_end') {
    try { return agentEndOnReviewEnd(id, o); } catch { return 'failed'; }
  }
  if (!PHASES[phase]) return 'skipped';
  try { agentStartOnPhase(id, phase, o); } catch {}
  return send(cardPhaseArgs(id, PHASES[phase]), o);
}

/** done.mjs 상태 기록 → card done 또는 upsert blocked. 막힌 이유는 마지막 verify 결과로만 고른다 */
export function onCardDone(id, status, { commit } = {}, o = {}) {
  const root = o.root ?? ROOT;
  if ((o.mode ?? dashMode(root, o.env ?? process.env)) === 'off') return 'skipped';
  const card = cardOf(root, id);
  try { agentEndOnDone(id, status, commit, o); } catch {}
  if (status === 'pass') return send(cardDoneArgs(card, { commit }), o);
  const lastVerify = readJsonl(join(root, 'harness/timing.jsonl')).findLast((e) => e.id === id && e.phase === 'verify');
  return send(cardUpsertArgs(card, { status: 'blocked', result: lastVerify?.ok === false ? RESULT.verifyFail : RESULT.blocked }), o);
}

/** round.mjs compile → round start */
export const onRoundStart = (round, ids, o = {}) => (ids.length ? send(roundStartArgs(round, ids), o) : 'skipped');

/** round.mjs integration-verify → event(work, good/bad) */
export function onIntegration(round, ok, failed, o = {}) {
  const run = `round-${round}`;
  send(agentEndArgs({ run, key: agentKey(run, undefined, 'verify', 1), status: ok ? 'ok' : 'failed', result: ok ? RESULT.integOk : RESULT.integFail }), o);
  return send(integrationArgs(round, ok, failed), o);
}

/**
 * round.mjs finish → (1) journal의 에이전트 시작·끝을 push로 몰아 보내기 (2) round end (3) 유료 실행 횟수·지출.
 * 실시간(agent start/end)을 놓친 에이전트와 리뷰 끝을 채운다. 같은 key라 이미 보낸 것은 한 번만 반영된다. 돌려주는 줄은 finish 출력에 붙는다
 */
export function onRoundFinish(round, result = {}, o = {}) {
  const root = o.root ?? ROOT;
  const mode = o.mode ?? dashMode(root, o.env ?? process.env);
  if (mode === 'off' || !existsSync(o.bin ?? DEFAULT_BIN)) return [];
  const so = { ...o, mode };
  const lines = [];
  try {
    const start = readJsonl(join(root, 'harness/timing.jsonl')).findLast((e) => e.phase === 'round_start' && e.round === round);
    const j = o.journal ? { file: o.journal, lines: readJsonl(o.journal) } : findJournal({ projectsDir: o.projectsDir, since: start?.t, ids: start?.ids });
    if (j) {
      const dir = dirname(j.file);
      const items = journalToItems(j.lines, {
        round,
        backlog: backlogOf(root),
        times: o.times ?? ((agentId) => edgeTimes(join(dir, `agent-${agentId}.jsonl`))),
        commitOf: o.commitOf ?? gitCommitOf(root),
        fallbackAt: start?.t,
      });
      if (items.length) lines.push(`대시보드: 에이전트 ${items.length}개 몰아 보냄(${send(['push', ...P], { ...so, items })})`);
    } else lines.push('대시보드: 이 라운드의 Workflow journal을 못 찾아 에이전트 목록은 건너뜀');
  } catch {}
  const ok = !(result.notPass ?? []).length && result.integration?.ok !== false;
  lines.push(`대시보드: 라운드 끝 ${ok ? 'ok' : 'failed'}(${send(roundEndArgs(round, ok), so)})`);
  const usage = usageArgsList(readJson(join(root, 'harness/live-budget.json'), {}), runCaps(root));
  const sent = usage.map((a) => send(a, so));
  lines.push(`대시보드: 한도 ${sent.filter((x) => x === 'sent').length}/${usage.length}개`);
  return lines;
}

// ---- CLI ----

function sampleCalls(root) {
  const card = { id: 'D-246', epic: 'ops', plain: '개발 대시보드에 진행 상황 알리기', risk: 'normal' };
  const high = { id: 'D-242', epic: 'web', plain: '분명히 시킨 일은 바로 하기', risk: 'high' };
  const bare = { id: 'D-100' };
  const journal = [
    { type: 'started', agentId: 'a1b2c3', label: 'D-246', phase: 'Build' },
    { type: 'result', agentId: 'a1b2c3', result: { id: 'D-246', status: 'pass', note: '(보내지 않는 note)' } },
    { type: 'started', agentId: 'a4d5e6', label: 'review:D-242', phase: 'Security' },
    { type: 'result', agentId: 'a4d5e6', result: { severe: [] } },
    { type: 'started', agentId: 'a7f8a9', label: 'integration-verify', phase: 'Integrate' },
  ];
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const items = journalToItems(journal, { round: 999, backlog: [{ id: 'D-246', model: 'opus' }, high], commitOf: () => 'abc1234', fallbackAt: now });
  return [
    ['card upsert(등록)', cardUpsertArgs(card, { status: 'queued' })],
    ['card upsert(risk high)', cardUpsertArgs(high, { status: 'queued' })],
    ['card upsert(plain 없음)', cardUpsertArgs(bare, { status: 'queued' })],
    ['card phase', cardPhaseArgs(card.id, 'verify')],
    ['card done', cardDoneArgs(card, { commit: 'abc1234' })],
    ['card upsert(막힘)', cardUpsertArgs(card, { status: 'blocked', result: RESULT.verifyFail })],
    ['round start', roundStartArgs(999, ['D-246', 'D-242'])],
    ['event(통합 통과)', integrationArgs(999, true)],
    ['event(통합 실패)', integrationArgs(999, false, ['D-246'])],
    ['push(에이전트)', ['push', ...P], items],
    ['agent start(builder)', agentStartArgs({ run: 'round-999', key: agentKey('round-999', 'D-246', 'builder', 1), card: 'D-246', role: 'builder', model: 'opus' })],
    ['agent start(verify, 카드 없음)', agentStartArgs({ run: 'round-999', key: agentKey('round-999', undefined, 'verify', 1), role: 'verify', model: 'haiku' })],
    ['agent end(ok)', agentEndArgs({ run: 'round-999', key: agentKey('round-999', 'D-246', 'builder', 1), status: 'ok', result: RESULT.pass, commit: 'abc1234' })],
    ['agent end(blocked)', agentEndArgs({ run: 'round-999', key: agentKey('round-999', 'D-246', 'builder', 1), status: 'blocked', result: RESULT.blocked })],
    ['agent end(review)', agentEndArgs({ run: 'round-999', key: agentKey('round-999', 'D-246', 'review', 1), status: 'ok', result: RESULT.reviewEnded })],
    ['round end', roundEndArgs(999, true)],
    ['job start', jobStartArgs({ id: 'job-check-1126', kind: 'other', title: '대시보드 연결 점검', epic: 'ops', host: 'mac' })],
    ['job end', jobEndArgs({ id: 'job-check-1126', status: 'ok', result: '점검 끝' })],
    ...usageArgsList(readJson(join(root, 'harness/live-budget.json'), {}), runCaps(root)).map((a) => [`usage set ${a[2]}`, a]),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const root = process.env.LABRE_HARNESS_ROOT ?? ROOT;
  try {
    if (argv[0] === 'check') {
      if (!existsSync(DEFAULT_BIN)) { console.log('명령 파일이 없다: 대시보드 호출은 모두 건너뛴다'); process.exit(0); }
      let bad = 0;
      for (const [name, args, items] of sampleCalls(root)) {
        const r = spawnSync(DEFAULT_BIN, [...args, '--dry-run'], { input: items ? items.map((x) => JSON.stringify(x)).join('\n') + '\n' : undefined, encoding: 'utf8', timeout: 10_000 });
        const why = r.status === 0 ? '통과' : `종료 코드 ${r.status}: ${(r.stdout + r.stderr).trim().split('\n')[0]?.slice(0, 120)}`;
        if (r.status !== 0) bad++;
        console.log(`${r.status === 0 ? 'ok ' : 'X  '} ${name}: ${why}`);
      }
      console.log(`지금 스위치: ${dashMode(root)} (harness/dash.json, LABRE_DASH)`);
      process.exit(bad ? 1 : 0);
    }
    if (argv[0] === 'job' && (argv[1] === 'start' || argv[1] === 'end')) {
      const args = argv[1] === 'start'
        ? jobStartArgs({ id: arg('--id'), kind: arg('--kind'), title: arg('--title'), epic: arg('--epic'), host: arg('--host') })
        : jobEndArgs({ id: arg('--id'), status: arg('--status'), result: arg('--result') });
      if (arg('--epic') && !EPICS.includes(arg('--epic'))) console.error(`경고: epic ${arg('--epic')}는 큰 일 표(${EPICS.join(', ')})에 없다. 대시보드에서 '분류 안 됨'으로 보인다`);
      const mode = argv.includes('--dry-run') ? 'dry' : dashMode(root);
      if (mode === 'off') { console.log('대시보드 연결이 꺼져 있어 보내지 않았다(harness/dash.json mode 또는 LABRE_DASH)'); process.exit(0); }
      const r = send(args, { root, mode });
      console.log(mode === 'dry' ? `job ${argv[1]}: 모양 확인 ${r === 'sent' ? '통과' : '실패'}(보내지 않음)` : `job ${argv[1]}: ${r === 'sent' ? '보냄' : r === 'skipped' ? '명령 파일 없음, 건너뜀' : '못 보냄(하네스는 계속)'}`);
      process.exit(0);
    }
    console.error('사용법: dash.mjs job start --id … --kind … --title … [--epic …] --host … | job end --id … --status ok|failed [--result …] | check');
    process.exit(2);
  } catch (e) {
    console.error(`거부: ${e.message}`);
    process.exit(2);
  }
}
