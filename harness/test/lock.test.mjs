import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { acquireDir, appendJsonl, releaseDir, updateJson, withLock } from '../lock.mjs';

const LOCK = fileURLToPath(new URL('../lock.mjs', import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), 'labre-lock-'));

// 자식 프로세스 N개가 같은 JSON 카운터를 lock 안에서 M번씩 올린다. lost update가 없으면 N*M이다.
const worker = (root, file, times) => `
import { updateJson, appendJsonl } from ${JSON.stringify(LOCK)};
for (let i = 0; i < ${times}; i++) {
  updateJson('counter', ${JSON.stringify(file)}, (c) => ({ n: (c.n ?? 0) + 1 }), { root: ${JSON.stringify(root)} });
  appendJsonl('log', ${JSON.stringify(file + '.jsonl')}, { pid: process.pid, i }, { root: ${JSON.stringify(root)} });
}`;

const runAll = (scripts) =>
  Promise.all(scripts.map((src) => new Promise((ok, fail) => {
    const p = spawn(process.execPath, ['--input-type=module', '-e', src], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('exit', (code) => (code === 0 ? ok() : fail(new Error(err))));
  })));

test('동시 작성자 6개가 같은 파일을 고쳐도 갱신이 사라지지 않는다', async () => {
  const root = tmp();
  const file = join(root, 'counter.json');
  await runAll(Array.from({ length: 6 }, () => worker(root, file, 25)));
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).n, 150);
  const lines = readFileSync(file + '.jsonl', 'utf8').trim().split('\n');
  assert.equal(lines.length, 150);
  lines.forEach((l) => JSON.parse(l)); // 줄이 섞이지 않았다
});

test('죽은 pid의 lock은 바로 치우고 잡는다', () => {
  const root = tmp();
  const dir = join(root, 'harness/.locks/x');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'owner.json'), JSON.stringify({ pid: 999999, host: hostname(), token: 'dead' }));
  const t = Date.now();
  assert.equal(withLock('x', () => 'ran', { root, timeoutMs: 2000 }), 'ran');
  assert.ok(Date.now() - t < 1500);
  assert.equal(existsSync(dir), false);
});

test('주인 정보가 없어도 staleMs보다 오래된 lock은 치운다', () => {
  const root = tmp();
  const dir = join(root, 'harness/.locks/y');
  mkdirSync(dir, { recursive: true });
  const old = new Date(Date.now() - 10_000);
  utimesSync(dir, old, old);
  assert.equal(withLock('y', () => 1, { root, staleMs: 5000, timeoutMs: 2000 }), 1);
});

test('살아 있는 주인의 lock은 기다리다 시간 초과로 던진다', () => {
  const root = tmp();
  const dir = join(root, 'held');
  const token = acquireDir(dir);
  assert.throws(() => acquireDir(dir, { timeoutMs: 200 }), /시간 초과/);
  assert.equal(releaseDir(dir, 'other-token'), false); // 남의 토큰으로는 못 푼다
  assert.equal(releaseDir(dir, token), true);
});

test('fn이 던져도 lock을 푼다', () => {
  const root = tmp();
  assert.throws(() => withLock('z', () => { throw new Error('boom'); }, { root }), /boom/);
  assert.equal(existsSync(join(root, 'harness/.locks/z')), false);
});

test('updateJson은 형식 함수를 쓴다', () => {
  const root = tmp();
  const file = join(root, 'b.json');
  updateJson('b', file, () => [{ a: 1 }, { b: 2 }], { root, fallback: [], format: (v) => '[\n' + v.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n' });
  assert.equal(readFileSync(file, 'utf8'), '[\n{"a":1},\n{"b":2}\n]\n');
  appendJsonl('j', join(root, 'j.jsonl'), { a: 1 }, { root });
  assert.equal(readFileSync(join(root, 'j.jsonl'), 'utf8'), '{"a":1}\n');
});
