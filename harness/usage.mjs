#!/usr/bin/env node
// 서브에이전트 transcript의 message.usage를 슬라이스별로 합산한다. LLM을 쓰지 않는다.
// 위치: 기본은 claude-dirs.mjs의 projectsDirs() 전부(CLAUDE_CONFIG_DIR, ~/.claude, ~/.claude-<이름>의 projects. 계정마다 대화 기록이 따로다). --projects <dir>을 주면 그 폴더 하나만 본다.
// 파일은 <프로젝트>/<세션ID>/**/agent-*.jsonl(서브에이전트, 재귀), 컨트롤타워 본문은 <프로젝트>/<세션ID>.jsonl. 같은 파일은 realpath로, 폴더 사이에 복사된 같은 message.id 줄은 처음 본 파일만 센다.
// 선택지: --no-write는 metrics.jsonl에 쓰지 않는다(재계산·시험용). transcript 글은 분류에만 쓰고 출력·metrics에 옮기지 않는다.
// 귀속: 첫 assistant 응답 전 사용자 메시지 어디서든(Workflow는 릴레이 메시지가 먼저 오고 계산된 과제가 둘째다) 줄머리의 SLICE:<id>. review:·관리자 등 마커 없는 것은 별도 집계. 같은 message.id는 여러 줄로 남으므로 마지막 줄만 센다.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectsDirs } from './claude-dirs.mjs';
import { ROOT, withLock, writeAtomic } from './lock.mjs';

const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text ?? textOf(x.content ?? '')).join('\n') : '');
const add = (o, u) => { o.input += u.input_tokens ?? 0; o.cacheRead += u.cache_read_input_tokens ?? 0; o.cacheCreate += u.cache_creation_input_tokens ?? 0; o.output += u.output_tokens ?? 0; };
const zero = () => ({ input: 0, cacheRead: 0, cacheCreate: 0, output: 0 });
const total = (o) => o.input + o.cacheRead + o.cacheCreate + o.output;
const effective = (o) => o.input + o.cacheCreate + o.output + Math.round(o.cacheRead * 0.1); // 캐시 읽기는 단가 약 1/10
// 실행만 센다. cat·sed로 스크립트를 읽은 명령은 빼고, 판정은 출력의 FAIL 줄로 한다.
const isVerify = (use) => use?.name === 'Bash' && /\bnode\s+(?:\S*\/)?harness\/verify\.mjs/.test(use.input?.command ?? '');
const readLines = (f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const hit = (o) => { const d = o.input + o.cacheRead + o.cacheCreate; return d ? o.cacheRead / d : 0; };
const k = (x) => `${Math.round(x / 1000)}k`;
const label = { slices: '하네스 슬라이스', tower: '컨트롤타워', review: '리뷰 서브', manager: '관리자 서브', other: '그 밖 서브' };

function classify(use) {
  const cmd = use?.input?.command ?? '';
  if (use?.name === 'Read') return use.input.limit ? ['구간 읽기', use.input.file_path] : ['전체 파일 읽기', use.input.file_path];
  if (/verify\.mjs|turbo|vitest|tsc|expo export|next build/.test(cmd)) return ['긴 테스트·빌드 출력', cmd.slice(0, 50)];
  if (use?.name === 'Bash') return ['긴 Bash 출력', cmd.slice(0, 50)];
  return [use?.name ?? '기타', ''];
}

export function recordUsage({ root = ROOT, round: optRound, since: optSince, until, session, projects, noWrite = false, now = new Date() } = {}) {
  const metricsPath = join(root, 'harness/metrics.jsonl');
  const old = existsSync(metricsPath) ? readFileSync(metricsPath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const round = Number(optRound ?? (old.at(-1)?.round ?? 0) + 1);
  const prior = old.filter((m) => m.round < round).at(-1);
  const since = optSince ?? old.find((m) => m.round === round)?.since ?? prior?.until ?? '1970-01-01T00:00:00Z';
  const sid = session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!sid) throw Object.assign(new Error('$CLAUDE_CODE_SESSION_ID가 없다. --session <id>로 지정한다.'), { code: 'NO_SESSION' });

  const dirs = projects ? [projects] : projectsDirs();
  if (!dirs.length) throw Object.assign(new Error('대화 기록 폴더(projects)를 찾지 못했다. ~/.claude/projects 등이 없다. --projects <dir>로 지정한다.'), { code: 'NO_PROJECTS' });
  const files = [], bodies = [], seenFile = new Set();
  const take = (list, f) => { let r = f; try { r = realpathSync(f); } catch { /* 그대로 */ } if (!seenFile.has(r)) { seenFile.add(r); list.push(f); } };
  const ls = (d, o) => { try { return readdirSync(d, o); } catch { return []; } };
  for (const projectsDir of dirs) {
    if (projects) readdirSync(projectsDir); // --projects는 지금처럼 못 읽으면 오류
    for (const p of ls(projectsDir)) {
      const body = join(projectsDir, p, `${sid}.jsonl`);
      if (existsSync(body)) take(bodies, body);
      const dir = join(projectsDir, p, sid);
      if (existsSync(dir)) for (const f of ls(dir, { recursive: true })) if (/agent-.*\.jsonl$/.test(f)) take(files, join(dir, f));
    }
  }
  // 폴더 사이에 복사된 같은 message.id 줄은 먼저 읽은 파일만 센다(같은 파일 안 여러 줄은 기존 규칙대로 마지막 줄)
  const claimed = new Set();
  const readUnique = (f) => {
    const lines = readLines(f), mine = new Set(), out = lines.filter((l) => { const id = l.type === 'assistant' ? l.message?.id : undefined; if (id === undefined) return true; if (claimed.has(id)) return false; mine.add(id); return true; });
    for (const id of mine) claimed.add(id);
    return out;
  };

  const slices = {}, models = {}, big = {}, reviews = { count: 0, effective: 0 };
  let unattributed = 0;
  const others = {};
  // 몫 집계: 같은 message.id는 마지막 줄만, since·until 밖 줄은 뺀다. 이름은 몫(slices·tower·review·manager·other)
  const whole = { slices: zero(), tower: zero(), review: zero(), manager: zero(), other: zero() };
  const wholeModels = {};
  const addWhole = (share, lines) => {
    const msgs = new Map();
    for (const l of lines) if (l.type === 'assistant' && l.message?.usage && l.timestamp >= since && !(until && l.timestamp > until)) msgs.set(l.message.id, l.message);
    for (const msg of msgs.values()) { add(whole[share], msg.usage); add((wholeModels[msg.model] ??= zero()), msg.usage); }
  };

  for (const f of files) {
    const lines = readUnique(f);
    const firstAsst = lines.findIndex((l) => l.type === 'assistant');
    const head = lines.slice(0, firstAsst < 0 ? lines.length : firstAsst).filter((l) => l.type === 'user').map((l) => textOf(l.message?.content)).join('\n');
    const m = head.match(/^\s*SLICE:(\S+)/m);
    if (!m) { unattributed++; const kind = /^\s*review:/m.test(head) ? 'review' : /harness-manager/.test(head) ? 'manager' : '기타'; others[kind] = (others[kind] ?? 0) + 1; addWhole(kind === 'review' ? 'review' : kind === 'manager' ? 'manager' : 'other', lines); continue; }
    const s = (slices[m[1]] ??= { ...zero(), verifyRuns: 0, verifyFails: 0, models: [] });
    const usage = new Map(), uses = new Map(), own = zero();
    for (const l of lines) {
      if (l.timestamp < since || (until && l.timestamp > until)) continue;
      if (l.type === 'assistant') {
        if (l.message.usage) usage.set(l.message.id, l.message);
        for (const c of Array.isArray(l.message.content) ? l.message.content : []) {
          if (c.type !== 'tool_use') continue;
          uses.set(c.id, c);
          if (isVerify(c)) s.verifyRuns++;
        }
      } else if (l.type === 'user' && Array.isArray(l.message?.content)) {
        for (const c of l.message.content) {
          if (c.type !== 'tool_result') continue;
          const text = textOf(c.content), size = text.length;
          if (isVerify(uses.get(c.tool_use_id)) && /^FAIL /m.test(text)) s.verifyFails++;
          if (size < 4000) continue;
          const [pattern, sample] = classify(uses.get(c.tool_use_id));
          const b = (big[pattern] ??= { count: 0, chars: 0, sample });
          b.count++; b.chars += size;
        }
      }
    }
    addWhole('slices', lines);
    for (const msg of usage.values()) {
      add(s, msg.usage);
      add(own, msg.usage);
      add((models[msg.model] ??= zero()), msg.usage);
      if (!s.models.includes(msg.model)) s.models.push(msg.model);
    }
    if (/security-reviewer/.test(head) && total(own)) { reviews.count++; reviews.effective += effective(own); }
  }

  for (const b of bodies) addWhole('tower', readUnique(b));
  for (const id of Object.keys(slices)) if (!total(slices[id])) delete slices[id]; // since 이전 활동뿐인 슬라이스는 제외
  const sum = zero();
  for (const k2 of Object.keys(sum)) sum[k2] = Object.values(slices).reduce((a, s) => a + s[k2], 0);
  const retries = Object.values(slices).reduce((a, s) => a + s.verifyFails, 0); // verify 횟수가 아니라 실제 FAIL 수
  const n = Object.keys(slices).length;
  const entry = { round, since, until: until ?? now.toISOString(), transcripts: files.length, unattributed, total: total(sum), effective: effective(sum), cacheHit: +hit(sum).toFixed(3), retries, reviews, sliceCount: n, slices, models, big,
    // 새 칸: 슬라이스 밖 몫까지 센 전체(기존 칸은 하네스 슬라이스만이라 뜻이 그대로다)
    whole: { shares: Object.fromEntries(Object.entries(whole).map(([k2, o]) => [k2, { total: total(o), effective: effective(o) }])), total: Object.values(whole).reduce((a, o) => a + total(o), 0), effective: Object.values(whole).reduce((a, o) => a + effective(o), 0), models: Object.fromEntries(Object.entries(wholeModels).map(([m, o]) => [m, { total: total(o), effective: effective(o) }])) } };
  // 다른 라운드의 usage.mjs와 동시에 돌아도 줄을 잃지 않게 lock 안에서 다시 읽고 원자적으로 쓴다
  if (!noWrite) withLock('metrics', () => {
    const cur = existsSync(metricsPath) ? readFileSync(metricsPath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    writeAtomic(metricsPath, [...cur.filter((m) => m.round !== round), entry].map((m) => JSON.stringify(m) + '\n').join(''));
  }, { root });

  const rows = Object.entries(slices).sort((a, b) => effective(b[1]) - effective(a[1]));
  const out = [`라운드 ${round} · ${since} 이후 · transcript ${files.length}개(마커 없음 ${unattributed}: ${JSON.stringify(others)}) · 슬라이스 ${n}`];
  out.push(`총 ${k(total(sum))} (입력 ${k(sum.input)}, 캐시읽기 ${k(sum.cacheRead)}, 캐시쓰기 ${k(sum.cacheCreate)}, 출력 ${k(sum.output)}) · 실효 ${k(effective(sum))} · 캐시 적중 ${(hit(sum) * 100).toFixed(1)}% · 재시도 ${retries} · 리뷰 ${reviews.count}건 실효 ${k(reviews.effective)}`);
  if (prior) {
    const per = (m) => (m.sliceCount ? m.effective / m.sliceCount : 0);
    out.push(`직전 대비: 실효 ${k(entry.effective - prior.effective)}, 슬라이스당 실효 ${k(per(prior))}→${k(per(entry))}, 적중 ${(prior.cacheHit * 100).toFixed(1)}%→${(entry.cacheHit * 100).toFixed(1)}%, 재시도 ${prior.retries}→${retries}`);
  }
  const W = entry.whole, pct = (x) => (W.effective ? ((x / W.effective) * 100).toFixed(1) : '0.0');
  out.push(`몫(실효 ${k(W.effective)}): ` + Object.entries(W.shares).map(([n2, v]) => `${label[n2]} ${k(v.effective)} ${pct(v.effective)}%`).join(' · '));
  out.push('전체 모델별: ' + Object.entries(W.models).map(([m, v]) => `${m} ${k(v.effective)} ${pct(v.effective)}%`).join(' · '));
  out.push('모델별:', ...Object.entries(models).map(([m, o]) => `  ${m}: 총 ${k(total(o))}, 실효 ${k(effective(o))}, 적중 ${(hit(o) * 100).toFixed(1)}%`));
  out.push('낭비 상위 5(실효 기준):', ...rows.slice(0, 5).map(([id, s]) => `  ${id}: 실효 ${k(effective(s))}, verify ${s.verifyRuns}회(실패 ${s.verifyFails})`));
  out.push('큰 도구 결과 패턴:', ...Object.entries(big).sort((a, b) => b[1].chars - a[1].chars).slice(0, 5).map(([p, b]) => `  ${p}: ${b.count}건, 약 ${k(b.chars / 4)} 토큰 (예: ${b.sample})`));
  out.push('슬라이스별 총 토큰:', ...rows.slice(0, 50 - out.length - 8).map(([id, s]) => `  ${id}: ${k(total(s))}`));
  return { entry, text: out.slice(0, 50).join('\n') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  try {
    const { text } = recordUsage({
      round: arg('--round') !== undefined ? Number(arg('--round')) : undefined,
      since: arg('--since'),
      until: arg('--until'),
      session: arg('--session'),
      projects: arg('--projects'),
      noWrite: argv.includes('--no-write'),
    });
    console.log(text);
  } catch (e) {
    if (e?.code === 'NO_SESSION' || e?.code === 'NO_PROJECTS') {
      console.error(e.message);
      process.exit(2);
    }
    throw e;
  }
}
