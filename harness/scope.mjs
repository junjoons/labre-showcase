// 슬라이스 수정 범위와 판결 집계. card·verify·done·round-summary가 같은 규칙을 쓴다.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// 레인이 소유한 패키지. 레인 안은 순차 실행이라 슬라이스끼리 겹치지 않고, 다른 레인은 여기 없으니 동시 수정분이 섞이지 않는다.
export const LANE_DIRS = { app: ['apps/app'], web: ['apps/web'], core: ['packages'], server: ['services', 'supabase', 'evals'] };

// 넓어진 범위가 보안 리뷰를 우회하지 못하게 한다. risk:normal은 여기를 못 고치고 new-card도 이 안을 겨냥한 normal 카드를 거부한다(R-011).
export const SECURITY = [
  'packages/vault-client/',
  'packages/shared/src/policy',
  'services/injector/',
  'services/worker/src/agent/',
  'services/worker/src/vault/',
  'services/worker/src/browser/',
  // R-009·R-010: 비밀이 DB·LLM에 남지 않게 하는 입구와 외부 글의 데이터 경계(D-48, D-56 severe)
  'services/worker/src/intake/',
  'services/worker/src/interaction/secret',
  'services/worker/src/interaction/data-guard',
  'services/worker/src/memory/secret-detector',
  'supabase/migrations/',
  'apps/app/src/features/vault/',
  'apps/app/modules/labre-keychain/',
];

// 세션 주소는 세션마다 바뀌므로 git 밖 .qa/claude-session.txt(컨트롤타워가 세션 시작 때 씀)에서 읽는다. 없으면 그 줄을 뺀다.
const sessionFile = join(root, '.qa', 'claude-session.txt');
const sessionUrl = existsSync(sessionFile) ? readFileSync(sessionFile, 'utf8').trim() : '';
export const TRAILER =
  'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>' +
  (/^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/.test(sessionUrl) ? `\nClaude-Session: ${sessionUrl}` : '');

// 다른 설계가 흡수해 접은 카드. 제목 앞머리 '[대체됨'이 표시다(state에는 pass|blocked만 있어 거기에 쓸 수 없다). next·round·round-summary가 이 한 곳을 본다.
export const superseded = (s) => /^\[대체됨/.test(s?.title ?? '');

export const pathSpecs = (s) => s.paths.map((p) => (p.includes('*') ? `:(glob)${p}` : p));
// 처리량 모드 하위 레인: 같은 레인의 다른 하위 레인이 지금 잡고 있는 패키지는 이 슬라이스의 verify·커밋 범위에서 뺀다.
// normal 모드에는 잡힌 하위 레인이 없으므로 범위가 예전과 같다.
export const scopeSpecs = (s, excluded = excludedDirs(s)) => [...LANE_DIRS[s.lane], ...pathSpecs(s), ...excluded.map((d) => `:(exclude)${d}`)];

// 패키지 디렉터리 하나, supabase, evals가 키다. 그 밖의 경로는 글롭 앞부분이 키다(services/** → services/, 레인 전체).
const PKG = /^(?:(?:apps|packages|services)\/[^/*]+|supabase|evals)(?=\/|$)/;
export const pathKey = (p) => {
  const prefix = p.split('*')[0];
  return prefix.match(PKG)?.[0] ?? prefix;
};
export const isPackageKey = (k) => PKG.test(k) && k.match(PKG)[0] === k;

/** 패키지 이름 → 디렉터리 */
export function packageDirs(r = root) {
  const map = new Map();
  const dirs = ['supabase', 'evals'];
  for (const base of ['apps', 'packages', 'services']) {
    try {
      dirs.push(...readdirSync(join(r, base)).map((d) => `${base}/${d}`));
    } catch {}
  }
  for (const d of dirs) {
    try {
      map.set(JSON.parse(readFileSync(join(r, d, 'package.json'), 'utf8')).name, d);
    } catch {}
  }
  return map;
}

/** 슬라이스가 건드리는 키: paths의 키와 verify 패키지 디렉터리 */
export function sliceKeys(s, pkgs = packageDirs()) {
  const keys = new Set(s.paths.map(pathKey));
  for (const t of String(s.verify ?? '').split(/\s+/).filter(Boolean)) {
    const name = t.replace(/\+bundle$/, '');
    keys.add(name === 'harness' ? 'harness/' : pkgs.get(name) ?? name);
  }
  return [...keys];
}

// 진행 중 슬라이스 표(round.mjs compile이 쓰고 done pass·round finish가 지운다). 다른 라운드와 하위 레인이 서로를 피하는 데 쓴다.
export const CLAIM_TTL_MS = 6 * 3600_000;
export const claimsPath = (r = root) => join(r, 'harness/claims.json');
const readJsonOr = (f, d) => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return d;
  }
};
export const readClaims = (r = root) => readJsonOr(claimsPath(r), {});
export const readState = (r = root) => readJsonOr(join(r, 'harness/state.json'), {});

/** 아직 끝나지 않은 claim. 잡은 뒤에 done 기록이 생겼거나 TTL이 지났으면 끝난 것이다 */
export function activeClaims(claims, state, now = Date.now()) {
  return Object.fromEntries(Object.entries(claims).filter(([id, c]) => (!state[id] || state[id].at < c.at) && now - Date.parse(c.at) < CLAIM_TTL_MS));
}

/** 같은 레인의 다른 하위 레인이 잡은 패키지 디렉터리 */
export function excludedDirs(s, claims = readClaims(), state = readState(), now = Date.now()) {
  const mine = claims[s.id];
  const own = new Set([...(mine?.dirs ?? []), ...s.paths.map(pathKey)]);
  const out = new Set();
  for (const [id, c] of Object.entries(activeClaims(claims, state, now))) {
    if (id === s.id || c.lane !== s.lane || !c.dirs || (mine && c.group === mine.group)) continue;
    for (const d of c.dirs) if (!own.has(d)) out.add(d);
  }
  return [...out];
}

export function packageOf(file) {
  const dir = file.match(/^(apps|packages|services)\/[^/]+|^supabase|^evals/)?.[0];
  const manifest = `${root}${dir}/package.json`;
  return dir && existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).name : null;
}

// 판결 제목 대괄호에 이 슬라이스 id가 있는 판결 수
export function rulingCount(id) {
  const path = root + 'docs/RULINGS.md';
  if (!existsSync(path)) return 0;
  return [...readFileSync(path, 'utf8').matchAll(/^## R-\S+ \[(.*)\]/gm)].filter((m) => m[1].split(/\s+/).includes(id)).length;
}
