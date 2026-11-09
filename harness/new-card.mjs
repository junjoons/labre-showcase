#!/usr/bin/env node
// 카드 등록을 한 명령으로 한다. 스키마 검사 → 다음 빈 id → backlog lock 안에서 한 줄 형식으로 쓰기 → git 뮤텍스 안에서 그 파일만 커밋.
// 사용: node harness/new-card.mjs '<카드 JSON>' | --file <경로>  [--no-commit] [--dry-run]
// id를 빼면 milestone을 접두어로 다음 번호를 붙인다(D → D-56, M1 → M1-25).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, readJson, withGitLock, withLock, writeAtomic } from './lock.mjs';
import { LANE_DIRS, SECURITY, TRAILER, packageDirs } from './scope.mjs';
import { mark } from './timing.mjs';

const KEYS = ['id', 'title', 'milestone', 'lane', 'deps', 'model', 'effort', 'risk', 'paths', 'docs', 'acceptance', 'verify'];
const MODELS = ['haiku', 'sonnet', 'opus'];
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

export const formatBacklog = (list) => '[\n' + list.map((s) => JSON.stringify(s)).join(',\n') + '\n]\n';

export function nextId(backlog, prefix) {
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  const max = backlog.reduce((m, s) => Math.max(m, Number(s.id.match(re)?.[1] ?? 0)), 0);
  return `${prefix}-${String(max + 1).padStart(2, '0')}`;
}

const strings = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim() && !x.includes('\n'));

/** 오류와 경고를 돌려준다. card는 고치지 않는다 */
export function validateCard(card, backlog, { packages, checkDoc } = {}) {
  const errors = [];
  const warnings = [];
  const bad = (m) => errors.push(m);
  if (!card || typeof card !== 'object' || Array.isArray(card)) return { errors: ['카드는 JSON 객체여야 한다'], warnings };
  for (const k of Object.keys(card)) if (!KEYS.includes(k)) bad(`모르는 키: ${k}`);
  if (typeof card.title !== 'string' || !card.title.trim() || /\n/.test(card.title)) bad('title: 한 줄 문자열');
  if (typeof card.milestone !== 'string' || !/^[A-Z][A-Z0-9]*$/.test(card.milestone)) bad('milestone: 대문자로 시작하는 짧은 이름(D, M1, H)');
  if (!Object.hasOwn(LANE_DIRS, card.lane)) bad(`lane: ${Object.keys(LANE_DIRS).join('|')}`);
  if (!MODELS.includes(card.model)) bad(`model: ${MODELS.join('|')}`);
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
  return { errors, warnings };
}

/** 검사하고 등록한다. 실패하면 던지고 아무것도 쓰지 않는다 */
export function registerCard(input, { root = ROOT, commit = true, dryRun = false, packages, checkDoc } = {}) {
  packages ??= new Set(packageDirs(root).keys());
  const file = join(root, 'harness/backlog.json');
  const { card, warnings } = withLock('backlog', () => {
    const backlog = readJson(file, []);
    const { errors, warnings } = validateCard(input, backlog, { packages, checkDoc });
    if (errors.length) throw Object.assign(new Error(errors.join('\n')), { code: 'INVALID' });
    const card = { id: input.id ?? nextId(backlog, input.milestone) };
    for (const k of KEYS.slice(1)) card[k] = input[k] ?? [];
    card.verify = input.verify.trim();
    if (!dryRun) writeAtomic(file, formatBacklog([...backlog, card]));
    return { card, warnings };
  }, { root });
  if (dryRun) return { id: card.id, card, warnings, sha: null };
  mark(card.id, 'card_created', {}, { root });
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
    console.error("사용법: new-card.mjs '<카드 JSON>' | --file <경로> [--no-commit] [--dry-run]");
    process.exit(2);
  }
  const { excerpt } = await import('./card.mjs');
  try {
    const r = registerCard(input, { commit: !argv.includes('--no-commit'), dryRun: argv.includes('--dry-run'), checkDoc: excerpt });
    for (const w of r.warnings) console.error(`경고: ${w}`);
    console.log(`${r.id} ${argv.includes('--dry-run') ? '검사 통과(쓰지 않음)' : '등록'}: ${r.card.title}${r.sha ? ` (커밋 ${r.sha})` : ''}`);
  } catch (e) {
    console.error(`거부:\n${e.message}`);
    process.exit(e.code === 'INVALID' ? 1 : 3);
  }
}
