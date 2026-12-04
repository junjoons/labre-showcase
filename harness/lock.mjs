// 공유 하네스 파일의 단일 작성자 lock과 git 쓰기 뮤텍스. mkdir은 확인과 생성을 한 번에 하므로 lock으로 쓴다.
// 주인 정보(owner.json)의 pid가 죽었거나 staleMs보다 오래되면 묵은 lock으로 보고 치운다.
// 치울 때는 고유 이름으로 rename한 뒤 지운다. 두 대기자가 동시에 치워도 rename은 한쪽만 성공한다.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const HOST = hostname();

export const pidAlive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};

export const readOwner = (dir) => {
  try {
    return JSON.parse(readFileSync(join(dir, 'owner.json'), 'utf8'));
  } catch {
    return null;
  }
};

/** pid가 죽었거나 staleMs보다 오래된 lock. host 칸이 없는 주인(홈 폴더 공용 자리, D-333)은 host 비교 없이 pid만 본다 */
export function isStale(dir, staleMs, now = Date.now()) {
  let mtime;
  try {
    mtime = statSync(dir).mtimeMs;
  } catch {
    return false; // 이미 없어졌다
  }
  const owner = readOwner(dir);
  if (owner && Number.isInteger(owner.pid) && (owner.host === undefined || owner.host === HOST) && !pidAlive(owner.pid)) return true;
  // 나이는 주인의 at으로, owner.json을 쓰기 직전의 짧은 틈이나 at이 깨진 경우는 폴더 나이로 판정한다
  const at = Date.parse(owner?.at ?? '');
  return now - (Number.isFinite(at) ? at : mtime) > staleMs;
}

function clearStale(dir) {
  const before = readOwner(dir)?.token;
  const tomb = `${dir}.stale-${process.pid}-${randomBytes(4).toString('hex')}`;
  try {
    renameSync(dir, tomb);
  } catch {
    return; // 다른 대기자가 먼저 치웠다
  }
  const after = readOwner(tomb)?.token;
  if (before !== after) {
    // 판정과 rename 사이에 새 주인이 들어왔다. 되돌려 놓는다(그 사이 또 생겼으면 새 쪽을 존중하고 버린다)
    try {
      renameSync(tomb, dir);
      return;
    } catch {}
  }
  rmSync(tomb, { recursive: true, force: true });
}

/** lock 디렉터리를 잡고 토큰을 돌려준다. 시간 안에 못 잡으면 던진다.
 * owner를 주면 owner.json은 host 없이 {pid, ...owner, token, at}(망루와 합의한 공용 자리 형식, 예 {pid, project, token, at}) */
export function acquireDir(dir, { staleMs = 120_000, timeoutMs = 120_000, pollMs = 25, owner = null } = {}) {
  mkdirSync(dirname(dir), { recursive: true });
  const token = `${process.pid}-${randomBytes(6).toString('hex')}`;
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      mkdirSync(dir);
      const at = new Date().toISOString();
      writeFileSync(join(dir, 'owner.json'), JSON.stringify(owner ? { pid: process.pid, ...owner, token, at } : { pid: process.pid, host: HOST, token, at }));
      return token;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    if (isStale(dir, staleMs)) clearStale(dir);
    if (Date.now() > deadline) throw new Error(`lock 대기 시간 초과: ${dir}`);
    sleep(pollMs + Math.floor(Math.random() * pollMs));
  }
}

/** 내 토큰일 때만 지운다. 묵은 lock으로 치워진 뒤 남의 lock을 지우지 않게 한다 */
export function releaseDir(dir, token) {
  if (readOwner(dir)?.token !== token) return false;
  rmSync(dir, { recursive: true, force: true });
  return true;
}

export const lockDir = (name, root = ROOT) => join(root, 'harness/.locks', name);

/** 이름 있는 데이터 lock 안에서 fn을 실행한다(동기) */
export function withLock(name, fn, opts = {}) {
  const dir = opts.dir ?? lockDir(name, opts.root);
  const token = acquireDir(dir, opts);
  try {
    return fn();
  } finally {
    releaseDir(dir, token);
  }
}

/** 모든 worktree가 공유하는 git 쓰기 뮤텍스. ref·객체·index 갱신을 직렬화한다 */
export function gitLockDir(root = ROOT) {
  const common = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, encoding: 'utf8' }).trim();
  return join(isAbsolute(common) ? common : resolve(root, common), 'labre-locks', 'git');
}
export const withGitLock = (fn, opts = {}) => withLock('git', fn, { timeoutMs: 300_000, ...opts, dir: gitLockDir(opts.root) });

/** 임시 파일에 쓰고 rename으로 교체한다. 읽는 쪽은 옛 내용이나 새 내용 중 하나만 본다 */
export function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}

export const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
};

export const readJsonl = (file) => {
  try {
    return readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((l) => {
      try {
        return [JSON.parse(l)];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
};

/** JSON 파일을 lock 안에서 읽고 고쳐 원자적으로 쓴다. fn이 돌려준 값을 쓴다 */
export function updateJson(name, file, fn, { fallback = {}, format = (v) => JSON.stringify(v, null, 1) + '\n', ...opts } = {}) {
  return withLock(name, () => {
    const next = fn(readJson(file, fallback));
    writeAtomic(file, format(next));
    return next;
  }, opts);
}

/** jsonl에 한 줄을 lock 안에서 덧붙인다 */
export function appendJsonl(name, file, entry, opts = {}) {
  return withLock(name, () => appendFileSync(file, JSON.stringify(entry) + '\n'), opts);
}
