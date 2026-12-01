#!/usr/bin/env node
// 카드의 verify 패키지와 실제로 바뀐 레인 패키지를 typecheck·test. 성공은 한 줄, 실패는 40줄 이내.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageOf, scopeSpecs } from './scope.mjs';
import { mark } from './timing.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const id = process.argv[2];
const s = JSON.parse(readFileSync(root + 'harness/backlog.json', 'utf8')).find((x) => x.id === id);
if (!s) { console.error(`없는 슬라이스: ${id}`); process.exit(2); }
const started = Date.now();
// 단계 시각. round.mjs integration-verify는 LABRE_TIMING_PHASE=integration_verify로 부른다
const finish = (ok) => { mark(id, process.env.LABRE_TIMING_PHASE || 'verify', { ms: Date.now() - started, ok }); process.exit(ok ? 0 : 1); };

// turbo가 부르는 pnpm을 corepack으로 연결한다. corepack enable 없이도 돈다.
const shim = mkdtempSync(join(tmpdir(), 'labre-pnpm-'));
writeFileSync(join(shim, 'pnpm'), '#!/bin/sh\nexec corepack pnpm "$@"\n');
chmodSync(join(shim, 'pnpm'), 0o755);
// LABRE_DASH=0: 시험이 부르는 하네스 스크립트가 개발 대시보드로 보내지 않게 한다(verify 자신의 단계 알림은 그대로)
const env = { ...process.env, PATH: `${shim}:${process.env.PATH}`, FORCE_COLOR: '0', NO_COLOR: '1', TURBO_TELEMETRY_DISABLED: '1', LABRE_DASH: '0' };
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28 });

// 포맷은 자동 수정만 하고 판정에 넣지 않는다.
const changed = run('git', ['ls-files', '-m', '-o', '-d', '--exclude-standard', '--', ...scopeSpecs(s)]).stdout.split('\n').filter(Boolean);
const present = changed.filter((f) => existsSync(root + f));
if (present.length) run('corepack', ['pnpm', 'exec', 'prettier', '--write', '--ignore-unknown', '--log-level=silent', ...present]);

// verify 토큰 `harness`는 turbo 패키지가 아니라 하네스 시험(node --test harness/test)이다. 하네스·scripts의 JS가 바뀌어도 돈다.
const tokens = s.verify.split(/\s+/).filter(Boolean);
const filters = [...new Set([...tokens.filter((t) => t !== 'harness').map((t) => t.replace('+bundle', '')), ...changed.map(packageOf).filter(Boolean)])];
const bundle = tokens.filter((t) => t.endsWith('+bundle')).map((t) => t.replace('+bundle', ''));
// 맥이 저전력 모드(배터리)면 패키지를 한 번에 하나씩 돌린다. 겹쳐 돌리면 CPU 제한 때문에 무관한 시험이 시간 제한에 걸린다(2026-11-17, D-223이 두 번 blocked).
// LABRE_VERIFY_CONCURRENCY로 직접 정할 수도 있다.
const lowPower = process.platform === 'darwin' && /lowpowermode\s+1/.test(spawnSync('pmset', ['-g'], { encoding: 'utf8' }).stdout || '');
const concurrency = process.env.LABRE_VERIFY_CONCURRENCY || (lowPower ? '1' : '');
const turbo = (tasks, fs) => run('corepack', ['pnpm', 'exec', 'turbo', 'run', ...tasks, ...fs.map((f) => `--filter=${f}`), ...(concurrency ? [`--concurrency=${concurrency}`] : []), '--output-logs=errors-only', '--log-order=grouped', '--continue', '--ui=stream']);
const runs = [];
if (filters.length) runs.push(turbo(['typecheck', 'test'], filters));
if (bundle.length) runs.push(turbo(['bundle'], bundle));
const harnessTests = tokens.includes('harness') || changed.some((f) => /^(harness|scripts)\/.*\.m?js$/.test(f));
if (harnessTests) runs.push(run('node', ['--test', '--test-reporter=dot', 'harness/test/*.test.mjs']));
if (existsSync(root + 'scripts/check-secrets.mjs')) runs.push(run('node', ['scripts/check-secrets.mjs']));

if (runs.every((r) => r.status === 0)) {
  console.log(`PASS ${id} (${[...filters, ...(harnessTests ? ['harness'] : [])].join(' ')})`);
  finish(true);
}
const text = runs.filter((r) => r.status !== 0).map((r) => r.stdout + r.stderr).join('\n');
mkdirSync(root + 'harness/.logs', { recursive: true });
writeFileSync(`${root}harness/.logs/${id}.txt`, text.slice(-20000)); // 관리자가 꼬리만 읽는다
const lines = [...new Set(text.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.replace(/^\S+:(typecheck|test|bundle): /, '').trimEnd()))].filter(Boolean);
const hits = lines.filter((l) => /error|fail|✗|×|❯|expected|received|secret|cannot find/i.test(l) && !/^\s*(Tasks|Cached|Time):|ELIFECYCLE|finished with error|run failed|ERROR\s+command/.test(l));
const shown = hits.length ? hits : lines.slice(-39);
console.log(`FAIL ${id}\n${shown.slice(0, 39).map((l) => l.slice(0, 200)).join('\n')}`);
finish(false);
