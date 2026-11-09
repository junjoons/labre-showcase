#!/usr/bin/env node
// 슬라이스 카드 출력. 참조된 문서 구간만 발췌한다.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANE_DIRS, SECURITY, excludedDirs, readClaims } from './scope.mjs';
import { mark } from './timing.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const DOCS = { ARCH: 'docs/ARCHITECTURE.md', SCREENS: 'docs/spec/SCREENS.md', PRODUCT: 'docs/spec/PRODUCT.md', DECISIONS: 'docs/DECISIONS.md', THREAT: 'docs/THREAT_MODEL.md' };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function excerpt(ref) {
  const [doc, key] = ref.split('#');
  if (!DOCS[doc] || !key) throw new Error(`잘못된 참조: ${ref}`);
  const lines = readFileSync(root + DOCS[doc], 'utf8').split('\n');
  const k = esc(key);
  const row = new RegExp(`^\\| ${k} \\|`);
  const out = lines.filter((l) => row.test(l));
  // 번호·제목으로 시작하는 제목을 먼저, 없으면 제목 안의 S-xx를 찾는다.
  const starts = new RegExp(`^#+ ${k}(\\.?\\s|$)`);
  const within = new RegExp(`^#+ .*\\b${k}\\b`);
  let i = lines.findIndex((l) => starts.test(l));
  if (i < 0) i = lines.findIndex((l) => within.test(l));
  if (i >= 0) {
    const level = lines[i].match(/^#+/)[0].length;
    let end = i + 1;
    while (end < lines.length && !(/^#+ /.test(lines[end]) && lines[end].match(/^#+/)[0].length <= level)) end++;
    out.push(...lines.slice(i, end));
  } else {
    const b = lines.findIndex((l) => l.startsWith(`**${key} `));
    if (b >= 0) {
      let end = b;
      while (end < lines.length && lines[end].trim()) end++;
      out.push(...lines.slice(b, end));
    }
  }
  if (!out.length) throw new Error(`구간 없음: ${ref}`);
  while (out.at(-1) === '') out.pop();
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  const backlog = JSON.parse(readFileSync(root + 'harness/backlog.json', 'utf8'));
  const s = backlog.find((x) => x.id === id);
  if (!s) { console.error(`없는 슬라이스: ${id}`); process.exit(2); }
  // 단계 시각: builder.md는 --as builder, 보안 리뷰는 --as review, 보안 수정은 --as fix로 부른다. 그냥 읽을 때는 남기지 않는다
  const as = process.argv[process.argv.indexOf('--as') + 1];
  if (process.argv.includes('--as') && ['builder', 'review', 'fix'].includes(as)) mark(id, `${as}_start`);
  const claim = readClaims()[id];
  const excluded = excludedDirs(s);
  const allowed = claim?.dirs
    ? `수정 허용: 위 paths와 이 하위 레인의 패키지(${claim.dirs.join(', ') || '없음'}). 처리량 모드 하위 레인이라 같은 레인의 다른 패키지는 다른 빌더가 작업 중이다${excluded.length ? `(${excluded.join(', ')})` : ''}. 그 밖은 수정 금지, 꼭 필요하면 blocked.`
    : `수정 허용: 위 paths와 레인 패키지(${LANE_DIRS[s.lane].join(', ')})${excluded.length ? `. 단 ${excluded.join(', ')}는 다른 하위 레인이 작업 중이라 제외` : ''}. 그 밖은 수정 금지, 꼭 필요하면 blocked.`;
  const read = (f) => (existsSync(root + f) ? readFileSync(root + f, 'utf8') : '');
  const lessons = read('harness/lessons.md').split('\n').filter((l) => l.startsWith(`- [${s.lane}]`) || l.startsWith('- [all]')).slice(-8);
  const rulings = read('docs/RULINGS.md').split(/^(?=## R-)/m).filter((r) => {
    const tags = r.match(/^## R-\S+ \[(.*)\]/)?.[1].split(/\s+/) ?? [];
    return tags.includes(s.id) || tags.includes(s.lane) || tags.includes('all');
  }).slice(-5).map((r) => r.trim());
  if (lessons.length) console.log(`## 교훈\n${lessons.join('\n')}\n`);
  if (rulings.length) console.log(`## 판결 (구속력 있음)\n${rulings.join('\n')}\n`);
  console.log(`# ${s.id} ${s.title}
milestone ${s.milestone} · lane ${s.lane} · risk: ${s.risk} · deps: ${s.deps.join(', ') || '없음'}
verify: ${s.verify}
paths (주 작업 범위):
${s.paths.map((p) => `- ${p}`).join('\n')}
${allowed}
${s.risk === 'high' ? '' : `risk normal은 보안 경계 수정 금지(paths에 있어도 done이 거부, 필요하면 blocked로 멈춤): ${SECURITY.join(', ')}\n`}
## 완료 조건 (문서와 어긋나면 이쪽이 우선)
${s.acceptance.map((a) => `- ${a}`).join('\n')}
`);
  for (const ref of s.docs) console.log(`## 발췌 ${ref}\n${excerpt(ref).join('\n')}\n`);
}
