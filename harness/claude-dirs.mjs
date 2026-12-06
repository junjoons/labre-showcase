// Claude 계정별 대화 기록 폴더(projects)를 찾는다. 노드 내장 모듈만 쓴다.
import { readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** 존재하는 projects 폴더 경로 배열. CLAUDE_CONFIG_DIR 먼저, 홈의 .claude·.claude-<이름>은 이름순. realpath로 중복 제거 */
export function projectsDirs({ env = process.env, home = homedir() } = {}) {
  const cands = [];
  if (env.CLAUDE_CONFIG_DIR) cands.push(join(env.CLAUDE_CONFIG_DIR, 'projects'));
  let names = [];
  try { names = readdirSync(home).filter((n) => n === '.claude' || n.startsWith('.claude-')).sort(); } catch { /* 홈을 못 읽으면 env 후보만 */ }
  for (const n of names) cands.push(join(home, n, 'projects'));
  const seen = new Set(), out = [];
  for (const c of cands) {
    try {
      if (!statSync(c).isDirectory()) continue;
      const real = realpathSync(c);
      if (seen.has(real)) continue;
      seen.add(real);
      out.push(c);
    } catch { /* 없거나 못 읽는 후보는 뺀다 */ }
  }
  return out;
}
