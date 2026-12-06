import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  RESULT,
  agentEndArgs,
  agentKey,
  agentOf,
  agentStartArgs,
  onIntegration,
  cardDoneArgs,
  cardUpsertArgs,
  dashMode,
  findJournal,
  jobEndArgs,
  jobStartArgs,
  journalToItems,
  onCardDone,
  onPhase,
  onRoundFinish,
  runCaps,
  send,
  usageArgsList,
} from '../dash.mjs';
import { formatBacklog } from '../new-card.mjs';

const NEW_CARD = fileURLToPath(new URL('../new-card.mjs', import.meta.url));
const ON = { LABRE_DASH: '1' };
// 이 파일 자체를 '있는 명령 파일'로 쓴다. 실제로 부르는 것은 언제나 가짜 run이다
const BIN = fileURLToPath(import.meta.url);

// 원 제목·acceptance·paths에 새면 안 되는 낱말을 심는다
const SECRET_CARD = {
  id: 'D-901',
  title: '원제목비밀 worker intake 경계 고침',
  epic: 'vault',
  plain: '비밀번호 입력 흐름 다듬기',
  milestone: 'D',
  lane: 'server',
  deps: [],
  model: 'sonnet',
  effort: 'high',
  risk: 'normal',
  paths: ['services/worker/src/경로비밀/**'],
  docs: [],
  acceptance: ['수락조건비밀 /Users/<가림:사용자>/x 를 고친다'],
  verify: '@labre/worker',
};
const LEAK = /원제목비밀|수락조건비밀|경로비밀|\/Users\/|빌더메모비밀/;

function fake() {
  const calls = [];
  const warns = [];
  return { calls, warns, opts: { env: ON, bin: BIN, run: (bin, args, o) => (calls.push({ args, input: o.input }), { status: 0 }), warn: (m) => warns.push(m) } };
}

function harnessRoot({ backlog = [SECRET_CARD], timing = [], live, dash } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'labre-dash-'));
  mkdirSync(join(root, 'harness'));
  mkdirSync(join(root, 'scripts/live'), { recursive: true });
  writeFileSync(join(root, 'harness/backlog.json'), formatBacklog(backlog));
  writeFileSync(join(root, 'harness/timing.jsonl'), timing.map((x) => JSON.stringify(x)).join('\n') + (timing.length ? '\n' : ''));
  if (live) writeFileSync(join(root, 'harness/live-budget.json'), JSON.stringify(live));
  if (dash) writeFileSync(join(root, 'harness/dash.json'), JSON.stringify(dash));
  writeFileSync(join(root, 'scripts/live/run.mjs'), "const COST = {\n  'live:chat-eval': { anthropicUsd: 0 },\n};\nconst MAX_RUNS = {\n  'live:worker': 2,\n  'live:chat-eval': 80,\n  'live:chat-judge': 40,\n};\n");
  return root;
}

test('허용 목록: 원 제목·acceptance·paths·note는 어떤 호출 인자에도 실리지 않는다', () => {
  const all = [
    cardUpsertArgs(SECRET_CARD, { status: 'queued' }),
    cardUpsertArgs(SECRET_CARD, { status: 'blocked', result: RESULT.verifyFail }),
    cardDoneArgs(SECRET_CARD, { commit: 'abc1234' }),
  ];
  for (const a of all) {
    assert.doesNotMatch(a.join(' '), LEAK);
    assert.ok(a.includes('--project') && a[a.indexOf('--project') + 1] === 'labre');
  }
  assert.deepEqual(all[0], ['card', 'upsert', 'D-901', '--project', 'labre', '--epic', 'vault', '--title', '비밀번호 입력 흐름 다듬기', '--status', 'queued']);
  // 커밋 해시처럼 생기지 않은 값은 버린다
  assert.equal(cardDoneArgs(SECRET_CARD, { commit: 'not a sha /x' }).includes('--commit'), false);

  const root = harnessRoot({ timing: [{ t: '2026-11-26T00:00:00Z', id: 'D-901', phase: 'verify', ok: false }] });
  const f = fake();
  onCardDone('D-901', 'blocked', {}, { ...f.opts, root });
  onCardDone('D-901', 'pass', { commit: 'abc1234' }, { ...f.opts, root });
  assert.equal(f.calls.length, 2);
  assert.doesNotMatch(JSON.stringify(f.calls), LEAK);
  assert.deepEqual(f.calls[0].args.slice(-4), ['--status', 'blocked', '--result', '검증 실패']);
  assert.deepEqual(f.calls[1].args, ['card', 'done', 'D-901', '--project', 'labre', '--result', '통과', '--commit', 'abc1234']);
});

test('plain 없는 카드는 제목 없이 id만, risk high는 --risk high --sensitive', () => {
  const bare = cardUpsertArgs({ ...SECRET_CARD, epic: undefined, plain: undefined }, { status: 'queued' });
  assert.equal(bare.includes('--title'), false);
  assert.equal(bare.includes('--epic'), false);
  assert.doesNotMatch(bare.join(' '), LEAK);
  const high = { ...SECRET_CARD, risk: 'high' };
  for (const a of [cardUpsertArgs(high, { status: 'queued' }), cardDoneArgs(high)]) {
    const i = a.indexOf('--risk');
    assert.deepEqual(a.slice(i, i + 3), ['--risk', 'high', '--sensitive']);
  }
  assert.equal(cardUpsertArgs(SECRET_CARD).includes('--sensitive'), false);
});

test('명령 없음·LABRE_DASH=0·시험·CI·꺼진 스위치에서는 부르지 않고, 느리거나 실패해도 던지지 않는다', () => {
  const f = fake();
  const args = ['card', 'phase', 'D-1', 'build', '--project', 'labre'];
  assert.equal(send(args, { ...f.opts, bin: join(tmpdir(), 'no-such-devdash') }), 'skipped');
  assert.equal(send(args, { ...f.opts, env: { LABRE_DASH: '0' } }), 'skipped');
  assert.equal(send(args, { ...f.opts, env: { LABRE_DASH: '1', NODE_TEST_CONTEXT: 'child' } }), 'skipped');
  assert.equal(send(args, { ...f.opts, env: { LABRE_DASH: '1', CI: 'true' } }), 'skipped');
  const root = harnessRoot();
  assert.equal(send(args, { ...f.opts, env: {}, root }), 'skipped'); // dash.json이 없으면 꺼짐
  assert.equal(f.calls.length, 0);

  assert.equal(dashMode(harnessRoot({ dash: { mode: 'on' } }), {}), 'on');
  assert.equal(dashMode(harnessRoot({ dash: { mode: 'dry' } }), {}), 'dry');
  assert.equal(dashMode(harnessRoot({ dash: { mode: 'on' } }), { LABRE_DASH: '0' }), 'off');
  assert.equal(dashMode(harnessRoot({ dash: { mode: 'yes' } }), {}), 'off');

  const warns = [];
  const base = { env: ON, bin: BIN, warn: (m) => warns.push(m) };
  assert.equal(send(args, { ...base, run: () => ({ status: null, timedOut: true }) }), 'failed');
  assert.equal(send(args, { ...base, run: () => { throw new Error('spawn 실패'); } }), 'failed');
  assert.equal(send(args, { ...base, run: () => ({ status: 1 }) }), 'failed');
  assert.equal(warns.length, 0);
  assert.equal(send(args, { ...base, run: () => ({ status: 3 }) }), 'failed');
  assert.equal(warns.length, 1);
  assert.match(warns[0], /걸러 내기.*card phase/);

  // dry는 --dry-run을 붙인다. 허용 목록 밖 플래그는 보내지 않는다
  const g = fake();
  send(args, { ...g.opts, mode: 'dry' });
  assert.equal(g.calls[0].args.at(-1), '--dry-run');
  assert.equal(send([...args, '--note', 'x'], g.opts), 'refused');
  assert.equal(send(['push', '--project', 'labre'], { ...g.opts, items: [{ op: 'agent.upsert', data: { key: 'k', note: 'x' } }] }), 'refused');
  assert.equal(g.calls.length, 1);
});

test('단계 줄만 card phase로 보낸다', () => {
  const f = fake();
  f.opts.root = harnessRoot(); // 라운드 밖: 에이전트 신호는 따로 시험한다
  assert.equal(onPhase('D-1', 'builder_start', f.opts), 'sent');
  assert.equal(onPhase('D-1', 'review_end', f.opts), 'skipped');
  assert.equal(onPhase('-', 'round_start', f.opts), 'skipped');
  assert.equal(onPhase('D-1', 'card_created', f.opts), 'skipped');
  onPhase('D-1', 'verify', f.opts);
  assert.deepEqual(f.calls.map((c) => c.args), [['card', 'phase', 'D-1', 'build', '--project', 'labre'], ['card', 'phase', 'D-1', 'verify', '--project', 'labre']]);
});

const JOURNAL = [
  { type: 'launched' },
  { type: 'started', key: 'v2:1', agentId: 'a1', label: 'D-901', phase: 'Build' },
  { type: 'result', key: 'v2:1', agentId: 'a1', result: { id: 'D-901', status: 'blocked', note: '빌더메모비밀 /Users/<가림:사용자> 실패' } },
  { type: 'started', key: 'v2:2', agentId: 'a2', label: 'D-901+', phase: 'Build' },
  { type: 'result', key: 'v2:2', agentId: 'a2', result: { id: 'D-901', status: 'pass', note: '빌더메모비밀' } },
  { type: 'started', key: 'v2:3', agentId: 'a3', label: 'review:D-901', phase: 'Security' },
  { type: 'result', key: 'v2:3', agentId: 'a3', result: { severe: ['원제목비밀 취약점'] } },
  { type: 'started', key: 'v2:4', agentId: 'a4', label: 'fix:D-901', phase: 'Security' },
  { type: 'failed', key: 'v2:4', agentId: 'a4' },
  { type: 'started', key: 'v2:5', agentId: 'a5', label: 'integration-verify', phase: 'Integrate' },
  { type: 'result', key: 'v2:5', agentId: 'a5', result: { ok: true, failed: [], note: 'PASS 통합 D-901' } },
  { type: 'started', key: 'v2:6', agentId: 'a6', label: '경로비밀 아무 이름', phase: 'Build' },
];

test('journal → 에이전트 목록: 역할·모델·상태·커밋을 만들고 결과 본문은 싣지 않는다', () => {
  const items = journalToItems(JOURNAL, {
    round: 7,
    backlog: [SECRET_CARD],
    times: (id) => ({ start: `2026-11-26T00:0${id[1]}:00Z`, end: `2026-11-26T00:0${id[1]}:30Z` }),
    commitOf: (id) => (id === 'D-901' ? 'abc1234' : null),
  });
  assert.doesNotMatch(JSON.stringify(items), LEAK);
  const by = Object.fromEntries(items.map((x) => [x.data.key, x.data]));
  assert.deepEqual(Object.keys(by), ['round-7:D-901:builder:1', 'round-7:D-901:builder:2', 'round-7:D-901:review:1', 'round-7:D-901:fix:1', 'round-7:verify:1', 'round-7:other:1']);
  assert.deepEqual(by['round-7:D-901:builder:1'], { key: 'round-7:D-901:builder:1', run_id: 'round-7', status: 'blocked', started_at: '2026-11-26T00:01:00Z', card_id: 'D-901', role: 'builder', model: 'sonnet', result_line: '막힘', ended_at: '2026-11-26T00:01:30Z' });
  assert.equal(by['round-7:D-901:builder:2'].model, 'opus'); // 상위 모델 재시도
  assert.equal(by['round-7:D-901:builder:2'].status, 'ok');
  assert.equal(by['round-7:D-901:builder:2'].commit, 'abc1234');
  assert.deepEqual([by['round-7:D-901:review:1'].role, by['round-7:D-901:review:1'].status, by['round-7:D-901:review:1'].result_line, by['round-7:D-901:review:1'].commit], ['review', 'blocked', '보안 리뷰에서 막힘', undefined]);
  assert.deepEqual([by['round-7:D-901:fix:1'].role, by['round-7:D-901:fix:1'].status, by['round-7:D-901:fix:1'].model], ['fix', 'failed', 'opus']);
  assert.deepEqual([by['round-7:verify:1'].role, by['round-7:verify:1'].status, by['round-7:verify:1'].model, by['round-7:verify:1'].card_id], ['verify', 'ok', 'haiku', undefined]);
  assert.deepEqual([by['round-7:other:1'].role, by['round-7:other:1'].status, 'ended_at' in by['round-7:other:1']], ['other', 'running', false]);
  assert.equal(items[0].at, '2026-11-26T00:01:30Z');
  assert.deepEqual(agentOf('D-5+', new Map([['D-5', { model: 'haiku' }]])), { card: 'D-5', role: 'builder', model: 'sonnet' });
});

test('라운드 끝: journal 몰아 보내기 → round end → 유료 실행 횟수·지출', () => {
  const live = {
    caps: { anthropicUsd: 110, kernelUsd: 1, sttUsd: 5 },
    spent: { anthropicUsd: 86.806316, kernelUsd: 0.406227, sttUsd: 0.008989 },
    runs: [{ command: 'live:chat-eval' }, { command: 'live:chat-eval' }, { command: 'live:chat-judge' }, { command: 'live:db' }],
  };
  const root = harnessRoot({ live, timing: [{ t: '2026-11-26T00:00:00Z', id: '-', phase: 'round_start', round: 7, ids: ['D-901'] }] });
  const journal = join(root, 'journal.jsonl');
  writeFileSync(journal, JOURNAL.map((x) => JSON.stringify(x)).join('\n') + '\n');
  const f = fake();
  const lines = onRoundFinish(7, { notPass: [], integration: { ok: true } }, { ...f.opts, root, journal, times: () => ({}), commitOf: () => 'abc1234' });
  assert.equal(f.calls[0].args.join(' '), 'push --project labre');
  const pushed = f.calls[0].input.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(pushed.length, 6);
  assert.equal(pushed[0].data.started_at, '2026-11-26T00:00:00Z'); // transcript가 없으면 라운드 시작 시각
  assert.deepEqual(f.calls[1].args, ['round', 'end', '7', '--project', 'labre', '--ok']);
  const usage = f.calls.slice(2).map((c) => c.args);
  assert.deepEqual(usage[0], ['usage', 'set', 'labre:chat-eval', '--name', '품질 측정: 대화', '--value', '2', '--cap', '80', '--unit', 'count']);
  assert.deepEqual(usage[1], ['usage', 'set', 'labre:chat-judge', '--name', '품질 측정: 채점', '--value', '1', '--cap', '40', '--unit', 'count']);
  assert.deepEqual(usage[2], ['usage', 'set', 'labre:anthropic', '--name', 'Anthropic API', '--sub', '하네스 실연동 장부', '--value', '86.81', '--cap', '110', '--unit', 'USD', '--money']);
  assert.equal(usage.length, 5);
  assert.doesNotMatch(JSON.stringify(f.calls), LEAK);
  assert.match(lines.join('\n'), /에이전트 6개/);

  const g = fake();
  onRoundFinish(7, { notPass: [{ id: 'D-901', status: 'blocked' }] }, { ...g.opts, root, journal, times: () => ({}), commitOf: () => null });
  assert.equal(g.calls[1].args.at(-1), '--failed');
  // 꺼져 있으면 아무 줄도, 아무 호출도 없다
  const h = fake();
  assert.deepEqual(onRoundFinish(7, {}, { ...h.opts, env: { LABRE_DASH: '0' }, root, journal }), []);
  assert.equal(h.calls.length, 0);
  assert.deepEqual(runCaps(root), { 'live:worker': 2, 'live:chat-eval': 80, 'live:chat-judge': 40 });
  assert.equal(usageArgsList({}, {}).length, 0);
});

test('라운드 시작 뒤에 바뀐, 이 라운드 카드를 띄운 journal을 찾는다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'labre-proj-'));
  const put = (sess, wf, lines, mtime) => {
    const d = join(dir, 'proj', sess, 'subagents/workflows', wf);
    mkdirSync(d, { recursive: true });
    const file = join(d, 'journal.jsonl');
    writeFileSync(file, lines.map((x) => JSON.stringify(x)).join('\n') + '\n');
    utimesSync(file, mtime, mtime);
    return file;
  };
  const since = '2026-11-26T00:00:00Z';
  put('s1', 'old', JOURNAL, new Date('2026-11-25T00:00:00Z'));
  put('s1', 'other', [{ type: 'started', agentId: 'b1', label: 'D-1' }], new Date('2026-11-26T02:00:00Z'));
  const want = put('s2', 'mine', JOURNAL, new Date('2026-11-26T01:00:00Z'));
  assert.equal(findJournal({ projectsDir: dir, since, ids: ['D-901'] })?.file, want);
  assert.equal(findJournal({ projectsDir: dir, since, ids: ['D-777'] }), null);
  assert.equal(findJournal({ projectsDir: join(dir, 'none'), since, ids: ['D-901'] }), null);
});

test('job: 종류·있는 곳·상태는 정해진 값만', () => {
  assert.deepEqual(jobStartArgs({ id: 'job-research-x-1126', kind: 'research', title: '연결 방식 조사', epic: 'chat', host: 'mac' }), ['job', 'start', '--project', 'labre', '--id', 'job-research-x-1126', '--kind', 'research', '--title', '연결 방식 조사', '--epic', 'chat', '--host', 'mac']);
  assert.throws(() => jobStartArgs({ id: 'j', kind: 'chat', title: 'x', host: 'mac' }), /kind/);
  assert.throws(() => jobStartArgs({ id: 'j', kind: 'build', title: 'x', host: 'aws' }), /host/);
  assert.throws(() => jobStartArgs({ id: 'a b', kind: 'build', title: 'x', host: 'mac' }), /id/);
  assert.deepEqual(jobEndArgs({ id: 'j-1', status: 'failed', result: '빌드 실패' }), ['job', 'end', '--project', 'labre', '--id', 'j-1', '--status', 'failed', '--result', '빌드 실패']);
  assert.throws(() => jobEndArgs({ id: 'j-1', status: 'done' }), /status/);
});

test('실제 진입점: 가짜 명령이 느리거나 종료 코드 3이어도 카드 등록은 끝나고, 인자는 허용 목록뿐이다', () => {
  for (const [script, expectWarn] of [['sleep 10', false], ['exit 3', true]]) {
    const home = mkdtempSync(join(tmpdir(), 'labre-home-'));
    mkdirSync(join(home, '.devdash/bin'), { recursive: true });
    const bin = join(home, '.devdash/bin/devdash');
    writeFileSync(bin, `#!/bin/sh\nprintf '%s\\n' "$@" >> "${join(home, 'calls.txt')}"\n${script}\n`);
    chmodSync(bin, 0o755);
    const root = mkdtempSync(join(tmpdir(), 'labre-card-'));
    mkdirSync(join(root, 'harness'));
    writeFileSync(join(root, 'harness/backlog.json'), formatBacklog([]));
    execFileSync('git', ['init', '-q'], { cwd: root });
    const { NODE_TEST_CONTEXT, CI, ...env } = process.env;
    const src = `import { registerCard } from ${JSON.stringify(NEW_CARD)};
const r = registerCard(${JSON.stringify({ ...SECRET_CARD, id: undefined, lane: 'app', paths: ['apps/app/src/경로비밀/**'], verify: '@labre/app' })}, { root: ${JSON.stringify(root)}, commit: false, packages: new Set(['@labre/app']) });
console.log('등록 ' + r.id);`;
    const started = Date.now();
    const out = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', env: { ...env, HOME: home, LABRE_DASH: '1' }, timeout: 20_000 });
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, /등록 D-01/);
    assert.ok(Date.now() - started < 9000, '시간 제한으로 끊겨야 한다');
    assert.equal(/걸러 내기/.test(out.stderr), expectWarn, out.stderr);
    const calls = readFileSync(join(home, 'calls.txt'), 'utf8');
    assert.match(calls, /^card\nupsert\nD-01\n--project\nlabre\n--epic\nvault\n--title\n비밀번호 입력 흐름 다듬기\n--status\nqueued\n/);
    assert.doesNotMatch(calls, LEAK);
  }
});

test('실시간 에이전트 신호: 단계 줄 → agent start/end, key는 finish의 몰아 보내기와 같다', () => {
  const T = (t, id, phase, extra = {}) => ({ t: `2026-11-26T00:0${t}:00Z`, id, phase, ...extra });
  const timing = [
    T(0, '-', 'round_start', { round: 7, ids: ['D-901'] }),
    T(1, 'D-901', 'builder_start'),
    T(2, 'D-901', 'builder_start'), // 재시도
  ];
  const root = harnessRoot({ timing });
  const f = fake();
  assert.equal(onPhase('D-901', 'builder_start', { ...f.opts, root }), 'sent');
  const starts = f.calls.map((c) => c.args).filter((a) => a[0] === 'agent');
  assert.deepEqual(starts, [['agent', 'start', '--project', 'labre', '--run', 'round-7', '--key', 'round-7:D-901:builder:2', '--card', 'D-901', '--role', 'builder', '--model', 'opus']]); // sonnet 카드의 재시도는 opus
  // finish가 같은 에이전트를 같은 key로 가리킨다
  const items = journalToItems(JOURNAL, { round: 7, backlog: [SECRET_CARD] });
  assert.ok(items.some((x) => x.data.key === starts[0][starts[0].indexOf('--key') + 1] && x.data.model === 'opus' && x.data.role === 'builder'));

  // 리뷰·fix·통합 확인(첫 줄만)
  const root2 = harnessRoot({ timing: [T(0, '-', 'round_start', { round: 7 })] });
  const g = fake();
  for (const [t, id, ph] of [[1, 'D-901', 'review_start'], [2, 'D-901', 'fix_start'], [3, 'D-901', 'integration_verify'], [4, 'D-902', 'integration_verify']]) {
    appendFileSync(join(root2, 'harness/timing.jsonl'), JSON.stringify(T(t, id, ph)) + '\n'); // mark처럼 줄을 쓴 뒤 부른다
    onPhase(id, ph, { ...g.opts, root: root2 });
  }
  const keys = g.calls.map((c) => c.args).filter((a) => a[0] === 'agent').map((a) => `${a[a.indexOf('--key') + 1]} ${a[a.indexOf('--role') + 1]} ${a.includes('--card')} ${a[a.indexOf('--model') + 1]}`);
  assert.deepEqual(keys, ['round-7:D-901:review:1 review true opus', 'round-7:D-901:fix:1 fix true opus', 'round-7:verify:1 verify false haiku']);

  // 순서: agent start → card phase
  const order = g.calls.map((c) => c.args.slice(0, 2).join(' '));
  assert.deepEqual(order.slice(0, 4), ['agent start', 'card phase', 'agent start', 'card phase']);

  // review_end → agent end 한 번, key는 start와 같다, 허용 목록 통과
  appendFileSync(join(root2, 'harness/timing.jsonl'), JSON.stringify(T(5, 'D-901', 'review_end')) + '\n');
  const before = g.calls.length;
  assert.equal(onPhase('D-901', 'review_end', { ...g.opts, root: root2 }), 'sent');
  const rEnds = g.calls.slice(before).map((c) => c.args);
  assert.deepEqual(rEnds, [['agent', 'end', '--project', 'labre', '--run', 'round-7', '--key', 'round-7:D-901:review:1', '--status', 'ok', '--result', '끝남']]);
  assert.equal(g.warns.length, 0);
  // review_start가 없거나 라운드 밖이면 보내지 않는다
  const none = fake();
  assert.equal(onPhase('D-901', 'review_end', { ...none.opts, root: harnessRoot({ timing: [T(0, '-', 'round_start', { round: 7 })] }) }), 'skipped');
  assert.equal(none.calls.length, 0);

  // 라운드 밖(round_start 없음, 또는 round_end 뒤)에는 보내지 않는다
  for (const timing of [[T(1, 'D-901', 'builder_start')], [T(0, '-', 'round_start', { round: 7 }), T(1, 'D-901', 'builder_start'), T(2, '-', 'round_end', { round: 7 })]]) {
    const h = fake();
    onPhase('D-901', 'builder_start', { ...h.opts, root: harnessRoot({ timing }) });
    assert.equal(h.calls.filter((c) => c.args[0] === 'agent').length, 0);
  }
  // 꺼져 있으면 아무 호출도 없다
  const off = fake();
  onPhase('D-901', 'builder_start', { ...off.opts, env: { LABRE_DASH: '0' }, root });
  assert.equal(off.calls.length, 0);
});

test('실시간 에이전트 끝: done과 통합 확인, 허용 목록 밖 필드와 보고 원문은 없다', () => {
  const T = (t, id, phase, extra = {}) => ({ t: `2026-11-26T00:0${t}:00Z`, id, phase, ...extra });
  const root = harnessRoot({ timing: [T(0, '-', 'round_start', { round: 7 }), T(1, 'D-901', 'builder_start'), T(2, 'D-901', 'fix_start'), T(3, 'D-901', 'done', { status: 'pass' })] });
  const f = fake();
  onCardDone('D-901', 'pass', { commit: 'abc1234' }, { ...f.opts, root });
  onCardDone('D-901', 'blocked', {}, { ...f.opts, root });
  onIntegration(7, false, ['D-901'], { ...f.opts, root });
  const ends = f.calls.map((c) => c.args).filter((a) => a[1] === 'end');
  assert.deepEqual(ends[0], ['agent', 'end', '--project', 'labre', '--run', 'round-7', '--key', 'round-7:D-901:fix:1', '--status', 'ok', '--result', '통과', '--commit', 'abc1234']);
  assert.deepEqual(ends[1].slice(-4), ['--status', 'blocked', '--result', '막힘']);
  assert.deepEqual(ends[2], ['agent', 'end', '--project', 'labre', '--run', 'round-7', '--key', 'round-7:verify:1', '--status', 'failed', '--result', '통합 확인 실패']);
  assert.equal(f.warns.length, 0); // 허용 목록 검사를 통과했다(refused 없음)
  assert.equal(agentKey('round-7', 'D-1', 'builder', 1), 'round-7:D-1:builder:1');
  assert.equal(agentStartArgs({ run: 'r', key: 'k', role: 'verify' }).includes('--model'), false);
  assert.equal(agentEndArgs({ run: 'r', key: 'k', status: 'ok', result: '통과', commit: 'not a sha' }).includes('--commit'), false);
  assert.doesNotMatch(JSON.stringify(f.calls), LEAK);
  // 이미 실시간으로 끝까지 보낸 에이전트를 finish가 다시 보내도 같은 key
  const again = journalToItems([{ type: 'started', agentId: 'z', label: 'D-901', phase: 'Build' }, { type: 'result', agentId: 'z', result: { status: 'pass' } }], { round: 7, backlog: [SECRET_CARD] });
  assert.equal(again[0].data.key, 'round-7:D-901:builder:1');
});

test('findJournal: projectsDir 없이 임시 HOME의 두 계정을 모두 보고 더 새 것을 고른다', () => {
  const home = mkdtempSync(join(tmpdir(), 'labre-home-'));
  const put = (acct, sess, lines, mtime) => {
    const d = join(home, acct, 'projects/proj', sess, 'subagents/workflows/wf');
    mkdirSync(d, { recursive: true });
    const file = join(d, 'journal.jsonl');
    writeFileSync(file, lines.map((x) => JSON.stringify(x)).join('\n') + '\n');
    utimesSync(file, mtime, mtime);
    return file;
  };
  const since = '2026-11-26T00:00:00Z';
  const saved = { HOME: process.env.HOME, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
  process.env.HOME = home;
  delete process.env.CLAUDE_CONFIG_DIR;
  try {
    const onlyNew = put('.claude-labre', 's1', JOURNAL, new Date('2026-11-26T01:00:00Z'));
    assert.equal(findJournal({ since, ids: ['D-901'] })?.file, onlyNew);
    const newer = put('.claude', 's2', JOURNAL, new Date('2026-11-26T03:00:00Z'));
    assert.equal(findJournal({ since, ids: ['D-901'] })?.file, newer);
    assert.equal(findJournal({ projectsDir: join(home, '.claude-labre/projects'), since, ids: ['D-901'] })?.file, onlyNew); // 인자를 주면 그 폴더만
  } finally {
    for (const [k, v] of Object.entries(saved)) v === undefined ? delete process.env[k] : (process.env[k] = v);
  }
});
