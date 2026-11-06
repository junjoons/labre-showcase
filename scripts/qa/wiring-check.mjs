#!/usr/bin/env node
// 사용: node scripts/qa/wiring-check.mjs
// 앱 화면 연결을 LLM 없이 정적으로 검사한다. 출력 15줄 이하, 실패하면 exit 1.
//  - 라우트 파일의 Placeholder
//  - 라우트에서 import로 닿지 않는 apps/app/src 모듈 (테스트는 그래프에서 뺀다)
//  - 실제 라우트와 안 맞는 href, router.push/replace/navigate 대상
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 알려진 예외. 이유를 함께 적는다.
const KNOWN_ORPHANS = new Set([
  // 'features/x/y.ts', // 이유
]);
const KNOWN_TARGETS = new Set([
  // '/경로', // 이유
]);

// 도달성 예외: 시작 라우트에서 링크로 닿지 않아도 되는 라우트. 이유를 함께 적는다.
// /sign-in은 세션이 없을 때 _layout.tsx의 보호 스택이 여는 시작 화면이다(D-02).
const START_ROUTES = ['/', '/onboarding', '/sign-in'];
const KNOWN_UNLINKED = new Set([
  '/exam', // S-13 진입 경로 미정(SCREENS: 푸시 N-05로 추정). 푸시로만 열린다
  '/pad', // S-14 패드 루트. 링크 없이 앱 실행 시 index가 패드면 PadBoard를 직접 렌더한다
]);

const MAX_LINES = 15;
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = join(root, 'apps', 'app', 'src');
const appDir = join(src, 'app');

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const rel = (path) => relative(src, path);
const isCode = (path) => /\.tsx?$/.test(path) && !/\.(test|d)\.tsx?$/.test(path);
const code = walk(src).filter(isCode);
const text = new Map(code.map((path) => [path, readFileSync(path, 'utf8')]));
const entries = code.filter((path) => path.startsWith(appDir));

function resolveImport(from, spec) {
  const base = resolve(dirname(from), spec);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ];
  return candidates.find((path) => existsSync(path) && statSync(path).isFile());
}

const IMPORT = /(?:\bfrom\s+|\bimport\s*\(?\s*|\brequire\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

function reachable() {
  const seen = new Set(entries);
  const queue = [...entries];
  while (queue.length) {
    const from = queue.pop();
    for (const [, spec] of (text.get(from) ?? '').matchAll(IMPORT)) {
      const to = resolveImport(from, spec);
      if (to && !seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return seen;
}

// src/app/deadline/[id].tsx -> ['deadline', '[id]'], index와 (그룹)은 경로에서 빠진다.
const routes = entries
  .filter((path) => !/(^|\/)_layout\.tsx?$/.test(path))
  .map((path) =>
    relative(appDir, path)
      .replace(/\.tsx?$/, '')
      .split('/')
      .filter((seg) => seg !== 'index' && !/^\(.*\)$/.test(seg)),
  );

const matchesRoute = (segments) =>
  routes.some(
    (route) =>
      route.length === segments.length &&
      route.every((seg, i) => /^\[.*\]$/.test(seg) || segments[i] === '*' || seg === segments[i]),
  );

const TARGET =
  /(?:\bhref=\{?\s*|\bhref:\s*|\brouter\.(?:push|replace|navigate)\(\s*)(['"`])(\/[^'"`]*)\1/g;

const failures = [];

for (const path of entries) {
  if (/\bPlaceholder\b/.test(text.get(path))) failures.push(`PLACEHOLDER ${rel(path)}`);
}

const seen = reachable();
for (const path of code) {
  if (!seen.has(path) && !KNOWN_ORPHANS.has(rel(path))) failures.push(`ORPHAN ${rel(path)}`);
}

for (const [path, body] of text) {
  for (const [, , raw] of body.matchAll(TARGET)) {
    const target = raw.replace(/\$\{[^}]*\}/g, '*').replace(/[?#].*$/, '');
    const segments = target.split('/').filter(Boolean);
    if (!KNOWN_TARGETS.has(target) && !matchesRoute(segments)) {
      failures.push(`TARGET ${raw} (${rel(path)})`);
    }
  }
}

// 도달성: 라우트 파일 + 그 파일이 import로 가져오는 모듈(다른 라우트 파일 제외)에서 나가는 링크를 간선으로 본다.
const routeKey = (segments) => `/${segments.join('/')}`;
const entryRoute = new Map(
  entries
    .filter((path) => !/(^|\/)_layout\.tsx?$/.test(path))
    .map((path) => [
      path,
      relative(appDir, path)
        .replace(/\.tsx?$/, '')
        .split('/')
        .filter((seg) => seg !== 'index' && !/^\(.*\)$/.test(seg)),
    ]),
);
const targetsOf = (entry) => {
  const seenMods = new Set([entry]);
  const queue = [entry];
  const out = [];
  while (queue.length) {
    const from = queue.pop();
    const body = text.get(from) ?? '';
    for (const [, , raw] of body.matchAll(TARGET)) {
      const segs = raw
        .replace(/\$\{[^}]*\}/g, '*')
        .replace(/[?#].*$/, '')
        .split('/')
        .filter(Boolean);
      for (const [path, route] of entryRoute) {
        if (
          route.length === segs.length &&
          route.every((seg, i) => /^\[.*\]$/.test(seg) || segs[i] === '*' || seg === segs[i])
        )
          out.push(path);
      }
    }
    for (const [, spec] of body.matchAll(IMPORT)) {
      const to = resolveImport(from, spec);
      if (to && !seenMods.has(to) && !entryRoute.has(to)) {
        seenMods.add(to);
        queue.push(to);
      }
    }
  }
  return out;
};
const startPaths = [...entryRoute]
  .filter(([, r]) => START_ROUTES.includes(routeKey(r)))
  .map(([p]) => p);
const visited = new Set(startPaths);
const todo = [...startPaths];
while (todo.length) {
  for (const to of targetsOf(todo.pop())) {
    if (!visited.has(to)) {
      visited.add(to);
      todo.push(to);
    }
  }
}
for (const [path, route] of entryRoute) {
  if (!visited.has(path) && !KNOWN_UNLINKED.has(routeKey(route))) {
    failures.push(`UNREACHABLE ${routeKey(route)}`);
  }
}

// 보호 스택: 루트 _layout.tsx가 Stack.Protected를 쓰면 모든 라우트가 name="..."으로 나와야 한다.
// 빠진 라우트는 expo-router가 보호 없이 붙여 세션 없이 열린다.
const rootLayout = text.get(join(appDir, '_layout.tsx')) ?? '';
if (/Stack\.Protected/.test(rootLayout)) {
  const named = new Set([...rootLayout.matchAll(/\bname="([^"]+)"/g)].map((m) => m[1]));
  for (const path of entries) {
    if (/(^|\/)_layout\.tsx?$/.test(path)) continue;
    const name = relative(appDir, path).replace(/\.tsx?$/, '');
    if (!named.has(name)) failures.push(`UNGUARDED ${name}`);
  }
}

if (failures.length === 0) {
  console.log(`WIRING ok routes=${routes.length} modules=${code.length}`);
  process.exit(0);
}
const shown = failures.slice(0, MAX_LINES - 1);
console.log(shown.join('\n'));
console.log(
  `WIRING fail ${failures.length}건${failures.length > shown.length ? ` (${shown.length}건만 표시)` : ''}`,
);
process.exit(1);
