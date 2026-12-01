#!/usr/bin/env node
// 사용: node qa-ax-check.mjs expect.json
// expect.json = { "라우트 [launch arg ...]": ["필수 문구", ...] }. .qa/ax/NN-슬러그.txt(OCR 결과)와 공백 제거 후 포함 비교, PASS/FAIL 한 줄씩(25줄 이하).
// OCR 오인식으로 FAIL 이면 몽타주로 확인한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = process.argv[2];
if (!arg || arg === '--help') {
  console.log('usage: node qa-ax-check.mjs expect.json');
  process.exit(arg ? 0 : 2);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const axDir = join(root, '.qa', 'ax');
const expect = JSON.parse(readFileSync(arg, 'utf8'));
const files = existsSync(axDir) ? readdirSync(axDir) : [];
// 키는 routes.txt 한 줄과 같다: `<경로> [launch arg ...]`(D-257). qa-sweep.sh slug_of와 같은 규칙.
function slugOf(key) {
  const [route, ...rest] = key.trim().split(/\s+/);
  const base = route.replace(/^\//, '').replace(/\//g, '_') || 'root';
  const extra = rest.join(' ');
  if (!extra) return base;
  return `${base}--${extra
    .replace(/^\s*-+/, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/-+$/, '')}`;
}
const lines = [];
for (const [route, texts] of Object.entries(expect)) {
  const slug = slugOf(route);
  const f = files.find((x) => x.replace(/^\d+-/, '') === `${slug}.txt`);
  if (!f) {
    lines.push(`SKIP ${route} (ocr 없음)`);
    continue;
  }
  const body = readFileSync(join(axDir, f), 'utf8');
  const strip = (x) => x.replace(/\s+/g, '');
  const flat = strip(body);
  const miss = texts.filter((t) => !flat.includes(strip(t)));
  lines.push(miss.length ? `FAIL ${route} missing: ${miss.join(' | ')}` : `PASS ${route}`);
}
console.log(lines.slice(0, 25).join('\n'));
process.exit(lines.some((l) => l.startsWith('FAIL')) ? 1 : 0);
