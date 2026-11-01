#!/usr/bin/env node
// 카드의 verify 패키지와 실제로 바뀐 레인 패키지를 typecheck·test. 성공은 한 줄, 실패는 40줄 이내.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageOf, scopeSpecs } from './scope.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const id = process.argv[2];
const s = JSON.parse(readFileSync(root + 'harness/backlog.json', 'utf8')).find((x) => x.id === id);
if (!s) { console.error(`없는 슬라이스: ${id}`); process.exit(2); }

// turbo가 부르는 pnpm을 corepack으로 연결한다. corepack enable 없이도 돈다.
const shim = mkdtempSync(join(tmpdir(), 'labre-pnpm-'));
writeFileSync(join(shim, 'pnpm'), '#!/bin/sh\nexec corepack pnpm "$@"\n');
chmodSync(join(shim, 'pnpm'), 0o755);
const env = { ...process.env, PATH: `${shim}:${process.env.PATH}`, FORCE_COLOR: '0', NO_COLOR: '1', TURBO_TELEMETRY_DISABLED: '1' };
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28 });

// 포맷은 자동 수정만 하고 판정에 넣지 않는다.
const changed = run('git', ['ls-files', '-m', '-o', '-d', '--exclude-standard', '--', ...scopeSpecs(s)]).stdout.split('\n').filter(Boolean);
const present = changed.filter((f) => existsSync(root + f));
if (present.length) run('corepack', ['pnpm', 'exec', 'prettier', '--write', '--ignore-unknown', '--log-level=silent', ...present]);

const tokens = s.verify.split(/\s+/);
const filters = [...new Set([...tokens.map((t) => t.replace('+bundle', '')), ...changed.map(packageOf).filter(Boolean)])];
const bundle = tokens.filter((t) => t.endsWith('+bundle')).map((t) => t.replace('+bundle', ''));
const turbo = (tasks, fs) => run('corepack', ['pnpm', 'exec', 'turbo', 'run', ...tasks, ...fs.map((f) => `--filter=${f}`), '--output-logs=errors-only', '--log-order=grouped', '--continue', '--ui=stream']);
const runs = [turbo(['typecheck', 'test'], filters)];
if (bundle.length) runs.push(turbo(['bundle'], bundle));
if (existsSync(root + 'scripts/check-secrets.mjs')) runs.push(run('node', ['scripts/check-secrets.mjs']));

if (runs.every((r) => r.status === 0)) {
  console.log(`PASS ${id} (${filters.join(' ')})`);
  process.exit(0);
}
const text = runs.filter((r) => r.status !== 0).map((r) => r.stdout + r.stderr).join('\n');
mkdirSync(root + 'harness/.logs', { recursive: true });
writeFileSync(`${root}harness/.logs/${id}.txt`, text.slice(-20000)); // 관리자가 꼬리만 읽는다
const lines = [...new Set(text.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.replace(/^\S+:(typecheck|test|bundle): /, '').trimEnd()))].filter(Boolean);
const hits = lines.filter((l) => /error|fail|✗|×|❯|expected|received|secret|cannot find/i.test(l) && !/^\s*(Tasks|Cached|Time):|ELIFECYCLE|finished with error|run failed|ERROR\s+command/.test(l));
const shown = hits.length ? hits : lines.slice(-39);
console.log(`FAIL ${id}\n${shown.slice(0, 39).map((l) => l.slice(0, 200)).join('\n')}`);
process.exit(1);
