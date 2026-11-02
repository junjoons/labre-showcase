#!/usr/bin/env node
// 사용: node qa-ax-check.mjs expect.json
// expect.json = { "라우트": ["필수 문구", ...] }. .qa/ax/NN-슬러그.txt(OCR 결과)와 공백 제거 후 포함 비교, PASS/FAIL 한 줄씩(25줄 이하).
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
const lines = [];
for (const [route, texts] of Object.entries(expect)) {
  const slug = route.replace(/^\//, '').replace(/\//g, '_') || 'root';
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
