import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const SID = 'sess-1';
const T = (h) => `2026-11-16T${h}:00:00Z`;
const asst = (id, input, ts, model = 'claude-test') => ({ type: 'assistant', timestamp: ts, message: { id, model, content: [], usage: { input_tokens: input, output_tokens: 0 } } });
const user = (text, ts = T('01:00')) => ({ type: 'user', timestamp: ts, message: { content: text } });
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'usage-'));
  const proj = join(root, '-p');
  const subs = join(proj, SID, 'subagents');
  mkdirSync(subs, { recursive: true });
  // 컨트롤타워: m1은 두 줄(마지막만 7000), m2 3000, since 밖 90000 → 10k
  writeFileSync(join(proj, `${SID}.jsonl`), jsonl([user('SECRET-TEXT'), asst('m1', 5000, T('02:00')), asst('m1', 7000, T('02:00')), asst('m2', 3000, T('03:00')), asst('m3', 90000, '2026-11-01T00:00:00Z'), asst('m4', 90000, T('23:00'))]));
  writeFileSync(join(subs, 'agent-a.jsonl'), jsonl([user('릴레이'), user('SLICE:X-1\nSECRET-TEXT'), asst('a1', 20000, T('02:00'), 'claude-opus')]));
  writeFileSync(join(subs, 'agent-b.jsonl'), jsonl([user('review: SECRET-TEXT'), asst('b1', 4000, T('02:00'))]));
  writeFileSync(join(subs, 'agent-c.jsonl'), jsonl([user('SECRET-TEXT 아무거나'), asst('c1', 6000, T('02:00'))]));
  writeFileSync(join(subs, 'agent-d.jsonl'), jsonl([user('harness-manager SECRET-TEXT'), asst('d1', 2000, T('02:00'))]));
  return root;
}
const metrics = new URL('../metrics.jsonl', import.meta.url);
const run = (root, extra = []) => spawnSync('node', [new URL('../usage.mjs', import.meta.url).pathname, '--projects', root, '--session', SID, '--round', '9999', '--since', '2026-11-16T00:00:00Z', '--until', T('12:00'), ...extra], { encoding: 'utf8' });

test('usage: 몫을 컨트롤타워·슬라이스·서브 종류별로 고정하고 metrics에 쓰지 않는다', () => {
  const before = readFileSync(metrics, 'utf8');
  const r = run(fixture(), ['--no-write']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(metrics, 'utf8'), before);
  const line = r.stdout.split('\n').find((l) => l.startsWith('몫('));
  // 합계 42k: 슬라이스 20k, 컨트롤타워 10k(같은 id 마지막 줄만, since·until 밖 제외), 리뷰 4k, 관리자 2k, 그 밖 6k
  assert.equal(line, '몫(실효 42k): 하네스 슬라이스 20k 47.6% · 컨트롤타워 10k 23.8% · 리뷰 서브 4k 9.5% · 관리자 서브 2k 4.8% · 그 밖 서브 6k 14.3%');
  assert.match(r.stdout, /전체 모델별: .*claude-opus 20k 47\.6%.*claude-test 22k 52\.4%/);
  assert.match(r.stdout, /슬라이스 1\b/); // 기존 슬라이스 집계는 그대로
  assert.ok(!r.stdout.includes('SECRET-TEXT'));
});

test('usage: 쓰기 모드는 기존 칸 옆에 whole만 더한다', () => {
  const lines = readFileSync(metrics, 'utf8').split('\n').filter(Boolean);
  try {
    const r = run(fixture());
    assert.equal(r.status, 0, r.stderr);
    const e = readFileSync(metrics, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((m) => m.round === 9999);
    assert.equal(e.effective, 20000); // 기존 칸 뜻 그대로: 슬라이스 합
    assert.equal(e.whole.effective, 42000);
    assert.equal(e.whole.shares.tower.total, 10000);
    assert.ok(!JSON.stringify(e).includes('SECRET-TEXT'));
  } finally {
    writeFileSync(metrics, lines.map((l) => l + '\n').join(''));
  }
});

// ---- 두 계정(~/.claude, ~/.claude-labre)을 --projects 없이 모두 센다 ----
const runHome = (home, extra = []) => spawnSync('node', [new URL('../usage.mjs', import.meta.url).pathname, '--session', SID, '--round', '9999', '--since', '2026-11-16T00:00:00Z', '--until', T('12:00'), '--no-write', ...extra], { encoding: 'utf8', env: { ...process.env, HOME: home, CLAUDE_CONFIG_DIR: '' } });
const putAgent = (home, acct, name, rows) => {
  const subs = join(home, acct, 'projects', '-p', SID, 'subagents');
  mkdirSync(subs, { recursive: true });
  writeFileSync(join(subs, name), jsonl(rows));
};

test('usage: --projects 없이 두 계정 기록을 합산하고 같은 message.id는 한 번만 센다', () => {
  const home = mkdtempSync(join(tmpdir(), 'usage-home-'));
  putAgent(home, '.claude', 'agent-a.jsonl', [user('SLICE:X-1'), asst('a1', 20000, T('02:00'))]);
  putAgent(home, '.claude-labre', 'agent-b.jsonl', [user('SLICE:X-2'), asst('b1', 5000, T('02:00'))]);
  // 같은 줄(같은 message.id)이 두 계정 폴더에 복사된 경우
  putAgent(home, '.claude', 'agent-c.jsonl', [user('SLICE:X-3'), asst('dup', 3000, T('02:00'))]);
  putAgent(home, '.claude-labre', 'agent-c.jsonl', [user('SLICE:X-3'), asst('dup', 3000, T('02:00'))]);
  const r = runHome(home);
  assert.equal(r.status, 0, r.stderr);
  console.log(r.stdout.split('\n')[0]);
  assert.match(r.stdout, /transcript 4개/);
  assert.match(r.stdout, /슬라이스 3\b/);
  assert.match(r.stdout, /몫\(실효 28k\)/); // 20k + 5k + 3k(같은 줄 중복 없음)
});

test('usage: 같은 파일을 두 이름으로 봐도(심볼릭 링크) 한 번만 센다', () => {
  const home = mkdtempSync(join(tmpdir(), 'usage-home-'));
  putAgent(home, '.claude', 'agent-a.jsonl', [user('SLICE:X-1'), asst('a1', 20000, T('02:00'))]);
  symlinkSync(join(home, '.claude/projects/-p'), join(home, '.claude-copy-p-link'));
  mkdirSync(join(home, '.claude-labre/projects'), { recursive: true });
  symlinkSync(join(home, '.claude/projects/-p'), join(home, '.claude-labre/projects/-p'));
  const r = runHome(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /transcript 1개/);
  assert.match(r.stdout, /몫\(실효 20k\)/);
});

test('usage: 한쪽 계정만 있어도 오류 없이 센다', () => {
  const home = mkdtempSync(join(tmpdir(), 'usage-home-'));
  putAgent(home, '.claude-labre', 'agent-b.jsonl', [user('SLICE:X-2'), asst('b1', 5000, T('02:00'))]);
  const r = runHome(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /몫\(실효 5k\)/);
});

test('usage: 후보 폴더가 하나도 없고 --projects도 없으면 알아볼 수 있는 오류', () => {
  const home = mkdtempSync(join(tmpdir(), 'usage-home-'));
  const r = runHome(home);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /projects/);
});
