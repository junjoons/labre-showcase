// 슬라이스 수정 범위와 판결 집계. card·verify·done·round-summary가 같은 규칙을 쓴다.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// 레인이 소유한 패키지. 레인 안은 순차 실행이라 슬라이스끼리 겹치지 않고, 다른 레인은 여기 없으니 동시 수정분이 섞이지 않는다.
export const LANE_DIRS = { app: ['apps/app'], web: ['apps/web'], core: ['packages'], server: ['services', 'supabase', 'evals'] };

// 넓어진 범위가 보안 리뷰를 우회하지 못하게 한다. risk:normal은 카드 paths에 없으면 여기를 못 고친다.
export const SECURITY = [
  'packages/vault-client/',
  'packages/shared/src/policy',
  'services/injector/',
  'services/worker/src/agent/',
  'services/worker/src/vault/',
  'services/worker/src/browser/',
  'supabase/migrations/',
  'apps/app/src/features/vault/',
  'apps/app/modules/labre-keychain/',
];

export const pathSpecs = (s) => s.paths.map((p) => (p.includes('*') ? `:(glob)${p}` : p));
export const scopeSpecs = (s) => [...LANE_DIRS[s.lane], ...pathSpecs(s)];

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
