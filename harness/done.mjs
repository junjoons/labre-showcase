#!/usr/bin/env node
// 상태·진행 기록을 갱신하고 pass면 카드 paths와 레인 패키지 안의 바뀐 파일만 커밋한다.
// state.json·progress.md는 데이터 lock 안에서 원자적으로 쓰고, 커밋은 모든 worktree가 공유하는 git 뮤텍스로 직렬화한다.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withGitLock, withLock, writeAtomic } from './lock.mjs';
import { SECURITY, TRAILER, claimsPath, rulingCount, scopeSpecs } from './scope.mjs';
import { onCardDone } from './dash.mjs';
import { mark } from './timing.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const [id, result, note, flag, unverified] = process.argv.slice(2);
const s = JSON.parse(readFileSync(root + 'harness/backlog.json', 'utf8')).find((x) => x.id === id);
if (!s || !['pass', 'blocked'].includes(result) || !note || (flag && (flag !== '--unverified' || !unverified))) {
  console.error('사용법: done.mjs <id> <pass|blocked> "<메모>" [--unverified "<내용>"]');
  process.exit(2);
}

const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const changedIn = (specs) => git('ls-files', '-m', '-o', '-d', '--exclude-standard', '--', ...specs).split('\n').filter(Boolean);
// 범위 스캔·상태 기록·claim 해제·커밋을 git 뮤텍스 하나 안에서 한다. 다른 하위 레인의 done이 이 사이에 끼면
// 내 claim이 풀린 것을 보고 아직 커밋 전인 내 파일을 자기 커밋에 쓸어 담을 수 있다.
function scan() {
  const changed = changedIn(scopeSpecs(s));
  if (s.risk !== 'high') {
    // R-011: normal은 paths가 넓은 glob이어도 보안 경계를 못 고친다. 고쳐야 하면 blocked로 멈추고 risk high 슬라이스로 간다
    const bad = changed.filter((f) => SECURITY.some((p) => f.startsWith(p)));
    if (bad.length) {
      console.error(`거부: risk:${s.risk} 슬라이스가 보안 경계를 고쳤다. 되돌리거나 blocked로 멈춘다:\n${bad.join('\n')}`);
      return null;
    }
  }
  return changed;
}

const oneLine = note.replace(/\s+/g, ' ').trim();
function recordState() {
  withLock('state', () => {
    const statePath = root + 'harness/state.json';
    const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {};
    state[id] = { status: result, note: oneLine, at: new Date().toISOString() };
    if (result === 'blocked') state[id].rulings = rulingCount(id); // 막힌 뒤에 나온 판결만 이 차단을 처리한 판결이다
    writeAtomic(statePath, JSON.stringify(state, null, 1) + '\n');

    const progressPath = root + 'harness/progress.md';
    const line = `- ${id} ${result} ${s.title}: ${oneLine}`;
    const old = existsSync(progressPath) ? readFileSync(progressPath, 'utf8').split('\n').filter((l) => l && !l.startsWith(`- ${id} `)) : [];
    writeAtomic(progressPath, [...old, line].join('\n') + '\n');
    if (unverified) appendFileSync(root + 'docs/UNVERIFIED.md', `- [${id}] ${unverified.replace(/\s+/g, ' ').trim()}\n`);
  });
}

let sha = null;
if (result === 'pass') {
  const ok = withGitLock(() => {
    const changed = scan();
    if (!changed) return false;
    recordState();
    // 진행 중 표에서 뺀다. 같은 레인의 다른 하위 레인이 이제 이 패키지를 범위에 넣는다
    withLock('claims', () => {
      if (!existsSync(claimsPath())) return;
      const claims = JSON.parse(readFileSync(claimsPath(), 'utf8'));
      if (!claims[id]) return;
      delete claims[id];
      writeAtomic(claimsPath(), JSON.stringify(claims, null, 1) + '\n');
    });
    git('config', '--local', 'user.name', '<가림:사용자>');
    git('config', '--local', 'user.email', '<가림:이메일>');
    const files = new Set(changed);
    if (unverified) files.add('docs/UNVERIFIED.md');
    for (const f of ['harness/state.json', 'harness/progress.md', 'harness/metrics.jsonl', 'harness/lessons.md', 'harness/backlog.json', 'harness/live-budget.json', 'harness/neon.json', 'harness/neon-ladder.json', 'harness/neon-metrics.jsonl', 'harness/neon-lessons.md', 'docs/RULINGS.md', 'docs/NEEDS_USER.md']) {
      if (existsSync(root + f)) files.add(f);
    }
    const list = [...files];
    git('add', '-A', '--', ...list);
    git('commit', '--only', '-m', `${id}: ${s.title}\n\n${oneLine}\n\n${TRAILER}`, '--', ...list);
    sha = git('rev-parse', '--short', 'HEAD').trim();
    console.log(`${id} pass: ${sha} (${list.length}개 파일)`);
    return true;
  });
  if (!ok) process.exit(1);
} else {
  recordState();
  console.log(`${id} blocked`);
}
mark(id, 'done', { status: result });
onCardDone(id, result, { commit: sha }, { root }); // 대시보드 카드 끝(실시간). note는 싣지 않는다
if (result === 'pass' && s.risk === 'high') {
  // R-011: 라운드 밖 빌더도 risk high면 보안 리뷰가 필수다. 라운드는 워크플로가 붙이고, 밖이면 호출자가 따로 돌린다
  mark(id, 'review_required');
  console.log(`보안 리뷰 필수(risk high): 라운드 밖이면 호출자가 security-reviewer를 돌리고, 리뷰어는 끝에 node harness/timing.mjs mark ${id} review_end를 실행한다. 그 전까지 round-summary의 reviewDue에 남는다`);
}
