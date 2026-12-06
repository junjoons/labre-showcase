#!/usr/bin/env node
// 카드 등록을 한 명령으로 한다. 스키마 검사 → 다음 빈 id → backlog lock 안에서 한 줄 형식으로 쓰기 → git 뮤텍스 안에서 그 파일만 커밋.
// 사용: node harness/new-card.mjs '<카드 JSON>' | --file <경로>  [--no-commit] [--dry-run] [--allow-new-epic]
// id를 빼면 milestone을 접두어로 다음 번호를 붙인다(D → D-56, M1 → M1-25).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, readJson, withGitLock, withLock, writeAtomic } from './lock.mjs';
import { LANE_DIRS, SECURITY, TRAILER, packageDirs } from './scope.mjs';
import { EPICS, onCardCreated } from './dash.mjs';
import { mark } from './timing.mjs';
import { AG_EFFORTS, KINDS, MODELS as AGY_MODELS, kindAllowed, readLadder } from './neon.mjs';

const KEYS = ['id', 'title', 'milestone', 'lane', 'deps', 'model', 'effort', 'risk', 'paths', 'docs', 'acceptance', 'verify'];
// 개발 대시보드용(선택): epic은 큰 일 id, plain은 주인이 바로 읽을 쉬운 말 한 줄. 없으면 경고만 하고 등록한다
const DASH_KEYS = ['epic', 'plain'];
// 일의 종류(선택). model neon·ag-sonnet·ag-opus 카드에는 필수이고 그 모델의 사다리(harness/neon-ladder.json)가 허용하는 단계까지만 받는다. 다른 카드는 받되 쓰지 않는다
const OPT_KEYS = ['kind'];
const MODELS = ['haiku', 'sonnet', 'opus', ...AGY_MODELS];
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

export const formatBacklog = (list) => '[\n' + list.map((s) => JSON.stringify(s)).join(',\n') + '\n]\n';

export function nextId(backlog, prefix) {
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  const max = backlog.reduce((m, s) => Math.max(m, Number(s.id.match(re)?.[1] ?? 0)), 0);
  return `${prefix}-${String(max + 1).padStart(2, '0')}`;
}

const strings = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim() && !x.includes('\n'));

/** 오류와 경고를 돌려준다. card는 고치지 않는다 */
// stages: 모델별 사다리 단계({ 'ag-sonnet': 'narrow', … }). neonStage는 neon의 단계, ag-*는 stages에 없으면 neon.json 기본 시작 단계(narrow)
export function validateCard(card, backlog, { packages, checkDoc, neonStage = 'read', stages = {}, allowNewEpic = false } = {}) {
  const errors = [];
  const warnings = [];
  const bad = (m) => errors.push(m);
  if (!card || typeof card !== 'object' || Array.isArray(card)) return { errors: ['카드는 JSON 객체여야 한다'], warnings };
  for (const k of Object.keys(card)) if (!KEYS.includes(k) && !DASH_KEYS.includes(k) && !OPT_KEYS.includes(k)) bad(`모르는 키: ${k}`);
  if (card.epic === undefined) warnings.push(`epic 없음: 대시보드에서 '분류 안 됨'으로 보인다(큰 일 표: ${EPICS.join(', ')})`);
  else if (typeof card.epic !== 'string' || !/^[a-z][a-z0-9-]{1,31}$/.test(card.epic)) bad('epic: 영문 소문자로 된 큰 일 id(chat, ui …)');
  else if (!EPICS.includes(card.epic)) {
    const msg = `epic ${card.epic}는 큰 일 표(${EPICS.join(', ')})에 없다. 새 큰 일이면 --allow-new-epic으로 등록하고 대시보드에 따로 알린다`;
    if (allowNewEpic) warnings.push(msg);
    else bad(msg);
  }
  if (card.plain === undefined) warnings.push('plain 없음: 대시보드에 쉬운 말 제목 없이 카드 번호만 보인다');
  else if (typeof card.plain !== 'string' || !card.plain.trim() || /\n/.test(card.plain)) bad('plain: 쉬운 말 한 줄 문자열');
  else {
    const plain = card.plain.trim();
    const len = [...plain].length;
    if (len > 30) bad(`plain이 ${len}자다. 30자 이내로 줄인다`);
    if (/^(?:D-\d|[A-Za-z])/.test(plain)) bad('plain이 카드 번호나 영문 개발 용어로 시작한다. 주인이 바로 읽을 우리말로 시작한다');
  }
  if (typeof card.title !== 'string' || !card.title.trim() || /\n/.test(card.title)) bad('title: 한 줄 문자열');
  if (typeof card.milestone !== 'string' || !/^[A-Z][A-Z0-9]*$/.test(card.milestone)) bad('milestone: 대문자로 시작하는 짧은 이름(D, M1, H)');
  if (!Object.hasOwn(LANE_DIRS, card.lane)) bad(`lane: ${Object.keys(LANE_DIRS).join('|')}`);
  if (typeof card.model === 'string' && /fable/i.test(card.model)) bad('Fable은 카드·서브에이전트에 배정하지 않는다');
  else if (!MODELS.includes(card.model)) bad(`model: ${MODELS.join('|')}`);
  if (card.kind !== undefined && !KINDS.includes(card.kind)) bad(`kind: ${KINDS.join('|')}`);
  if (AGY_MODELS.includes(card.model)) {
    // 연구 5-1: 보안·권한·금고는 Claude 몫. Neon과 [보조 모델 연동 세부 가림] Claude(ag-*)는 risk normal과 모델별 사다리 단계 안에서만
    const stage = card.model === 'neon' ? neonStage : stages[card.model] ?? 'narrow';
    const name = card.model === 'neon' ? 'Neon' : card.model;
    if (card.risk === 'high') bad(`model ${card.model}은 risk high 카드에 배정하지 않는다(보안·권한·금고는 Claude 몫)`);
    if (card.model !== 'neon' && EFFORTS.includes(card.effort) && !AG_EFFORTS.includes(card.effort)) bad(`model ${card.model}의 effort는 ${AG_EFFORTS.join('|')}만 된다([보조 모델 연동 세부 가림]의 Claude에는 xhigh·max가 없다). xhigh·max는 Claude 정식 모델로 등록한다`);
    if (card.kind === undefined) bad(`model ${card.model} 카드에는 kind(${KINDS.join('|')})가 있어야 한다`);
    else if (KINDS.includes(card.kind) && !kindAllowed(card.kind, stage)) bad(`지금 ${name} 단계는 ${stage}. Claude 모델로 등록하거나 사다리가 오를 때까지 기다린다`);
  }
  if (!EFFORTS.includes(card.effort)) bad(`effort: ${EFFORTS.join('|')}`);
  if (!['normal', 'high'].includes(card.risk)) bad('risk: normal|high');
  if (card.id !== undefined) {
    if (typeof card.id !== 'string' || !/^[A-Z][A-Z0-9]*-\d+$/.test(card.id)) bad('id: <접두어>-<번호>');
    else if (backlog.some((s) => s.id === card.id)) bad(`이미 있는 id: ${card.id}`);
  }
  if (!strings(card.deps ?? [])) bad('deps: 문자열 배열');
  else for (const d of card.deps ?? []) if (!backlog.some((s) => s.id === d)) bad(`없는 deps: ${d}`);
  if (!strings(card.paths) || !card.paths.length) bad('paths: 비어 있지 않은 문자열 배열');
  else for (const p of card.paths) if (p.startsWith('/') || p.split('/').includes('..')) bad(`paths는 저장소 상대 경로: ${p}`);
  if (!strings(card.acceptance) || !card.acceptance.length) bad('acceptance: 비어 있지 않은 문자열 배열');
  if (!strings(card.docs ?? [])) bad('docs: 문자열 배열');
  else if (checkDoc) for (const ref of card.docs ?? []) {
    try {
      checkDoc(ref);
    } catch (e) {
      bad(`docs ${ref}: ${e.message}`);
    }
  }
  if (typeof card.verify !== 'string' || !card.verify.trim()) bad('verify: turbo 필터(공백으로 여럿, +bundle) 또는 harness');
  else for (const t of card.verify.trim().split(/\s+/)) {
    const name = t.replace(/\+bundle$/, '');
    if (name === 'harness' && t === name) continue;
    if (!packages?.has(name)) bad(`verify 패키지 없음: ${t}`);
  }
  if (card.risk === 'normal' && strings(card.paths)) {
    // R-011: 보안 경계 안을 겨냥한 normal 카드는 리뷰 없이 경계를 고치게 된다(D-11 012 마이그레이션, D-55 agent/loop.ts)
    const inside = card.paths.filter((p) => SECURITY.some((x) => p.startsWith(x)));
    if (inside.length) bad(`보안 경계 paths(${inside.join(', ')})는 risk high로만 등록한다. 보안 리뷰가 붙어야 한다`);
    const covers = card.paths.filter((p) => !inside.includes(p) && SECURITY.some((x) => x.startsWith(p.split('*')[0])));
    if (covers.length) warnings.push(`paths(${covers.join(', ')})가 보안 경계를 덮는다. risk normal이라 그 안의 수정은 done이 거부한다`);
  }
  if (Object.hasOwn(LANE_DIRS, card.lane) && strings(card.acceptance) && strings(card.paths)) {
    // R-008: 인수 기준이 다른 레인 패키지를 요구하면 빌더가 막히거나 기준을 바꾼다(D-11 packages/shared)
    const own = [...LANE_DIRS[card.lane], ...card.paths.map((p) => p.split('*')[0])];
    const named = new Set(card.acceptance.join(' ').match(/(?<![\w./-])(?:apps|packages|services)\/[\w-]+|(?<![\w./-])supabase\/[\w-]+/g) ?? []);
    const foreign = [...named].filter((n) => !own.some((o) => n.startsWith(o) || o.startsWith(n + '/')));
    if (foreign.length) warnings.push(`acceptance가 레인(${card.lane})과 paths 밖 ${foreign.join(', ')}를 말한다. paths에 넣거나 그 레인 슬라이스로 나눈다`);
  }
  if (AGY_MODELS.includes(card.model) && strings(card.acceptance)) warnings.push(...neonTextWarnings(card.acceptance));
  return { errors, warnings };
}

// D-472: Neon·ag 카드 글 검사(경고만). 빌더가 못 하는 일을 요구하면 Neon이 글자 그대로 멈추거나 AC가 늘 unverified로 남는다(D-378·D-425·D-436·D-448)
const NEON_TEXT_RULES = [
  [/harness\/verify\.mjs/, '빌더가 verify.mjs를 돌리라고 한다(허용 명령이 아니라 그 AC는 늘 unverified가 된다)', "'하네스가 돌린다'로 쓴다"],
  [/`(?:python3?|jq|find|rm|chmod|npx)(?=[\s`])[^`]*`|(?:^|[\s(])(?:python3?|jq|npx)(?![\w./-])|pnpm --filter|pnpm test|node -e/, '허용 명령(ls·cat·head·tail·wc·grep·git status|diff|log|show·node --test·pnpm exec turbo)이 아닌 명령을 돌리라고 한다(자동 거부되어 실행이 끝난다)', "'허용된 시험 범위 안이면 고치고, 밖이면 끝낼 수 있는 만큼 끝내고 막힌 파일을 not_done에 적는다'로 쓴다"],
  [/막히면 blocked|blocked로 멈|blocked\(paths_insufficient\)|stop as blocked/i, "'막히면 blocked로 멈춘다'고 쓰면 Neon이 파일 하나 안 고치고 글자 그대로 멈춘다", "'허용된 시험 범위 안이면 고치고, 밖이면 끝낼 수 있는 만큼 끝내고 막힌 파일을 not_done에 적는다'로 쓴다"],
  [/(?:^|[\s`'"(])(?:~\/|\/Users\/)|\.qa\/|harness\/timing\.jsonl|harness\/\.neon\//, '저장소 밖 경로나 git이 무시하는 파일을 읽으라고 한다(worktree 밖 읽기는 거부되고 일회용 폴더에는 그 파일이 없다)', '필요한 내용을 카드 글에 옮겨 쓴다'],
];
export const neonTextWarnings = (acceptance) =>
  acceptance.flatMap((text, i) => NEON_TEXT_RULES.filter(([re]) => re.test(text)).map(([, what, how]) => `AC${i + 1}: ${what}. ${how}`));

/** 검사하고 등록한다. 실패하면 던지고 아무것도 쓰지 않는다 */
export function registerCard(input, { root = ROOT, commit = true, dryRun = false, allowNewEpic = false, packages, checkDoc } = {}) {
  packages ??= new Set(packageDirs(root).keys());
  const file = join(root, 'harness/backlog.json');
  const { card, warnings } = withLock('backlog', () => {
    const backlog = readJson(file, []);
    const { errors, warnings } = validateCard(input, backlog, { packages, checkDoc, neonStage: readLadder(root).stage, stages: Object.fromEntries(AGY_MODELS.map((m) => [m, readLadder(root, m).stage])), allowNewEpic });
    if (errors.length) throw Object.assign(new Error(errors.join('\n')), { code: 'INVALID' });
    const card = { id: input.id ?? nextId(backlog, input.milestone), title: input.title };
    for (const k of DASH_KEYS) if (input[k] !== undefined) card[k] = k === 'plain' ? input[k].trim() : input[k];
    for (const k of KEYS.slice(2)) card[k] = input[k] ?? [];
    for (const k of OPT_KEYS) if (input[k] !== undefined) card[k] = input[k];
    card.verify = input.verify.trim();
    if (!dryRun) writeAtomic(file, formatBacklog([...backlog, card]));
    return { card, warnings };
  }, { root });
  if (dryRun) return { id: card.id, card, warnings, sha: null };
  mark(card.id, 'card_created', {}, { root });
  onCardCreated(card, { root }); // 대시보드 card upsert(queued). 원 제목·acceptance·paths는 보내지 않는다
  let sha = null;
  if (commit) {
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    sha = withGitLock(() => {
      // 다른 등록이 먼저 같은 파일을 커밋했으면 할 일이 없다
      if (!git('status', '--porcelain', '--', 'harness/backlog.json').trim()) return null;
      git('-c', 'user.name=<가림:사용자>', '-c', 'user.email=<가림:이메일>', 'commit', '--only', '-m', `${card.id} 백로그 등록: ${card.title}\n\n${TRAILER}`, '--', 'harness/backlog.json');
      return git('rev-parse', '--short', 'HEAD').trim();
    }, { root });
  }
  return { id: card.id, card, warnings, sha };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--file');
  const raw = i >= 0 ? readFileSync(argv[i + 1], 'utf8') : argv.find((a) => !a.startsWith('--'));
  let input;
  try {
    input = JSON.parse(raw ?? '');
  } catch {
    console.error("사용법: new-card.mjs '<카드 JSON>' | --file <경로> [--no-commit] [--dry-run] [--allow-new-epic]");
    process.exit(2);
  }
  const { excerpt } = await import('./card.mjs');
  try {
    const r = registerCard(input, { commit: !argv.includes('--no-commit'), dryRun: argv.includes('--dry-run'), allowNewEpic: argv.includes('--allow-new-epic'), checkDoc: excerpt });
    for (const w of r.warnings) console.error(`경고: ${w}`);
    console.log(`${r.id} ${argv.includes('--dry-run') ? '검사 통과(쓰지 않음)' : '등록'}: ${r.card.title}${r.sha ? ` (커밋 ${r.sha})` : ''}`);
  } catch (e) {
    console.error(`거부:\n${e.message}`);
    process.exit(e.code === 'INVALID' ? 1 : 3);
  }
}
