import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { projectsDirs } from '../claude-dirs.mjs';

const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), 'cdirs-')));
const mk = (...p) => { const d = join(...p); mkdirSync(d, { recursive: true }); return d; };

test('projectsDirs: 홈의 .claude와 .claude-<이름> 두 계정이 이름순으로 나온다', () => {
  const home = tmp();
  const b = mk(home, '.claude-labre/projects');
  const a = mk(home, '.claude/projects');
  assert.deepEqual(projectsDirs({ env: {}, home }), [a, b]);
  assert.deepEqual(projectsDirs({ env: {}, home }), [a, b]); // 결정적
});

test('projectsDirs: CLAUDE_CONFIG_DIR는 홈 밖이어도 먼저 나온다', () => {
  const home = tmp(), out = tmp();
  const a = mk(home, '.claude/projects');
  const c = mk(out, 'cfg/projects');
  assert.deepEqual(projectsDirs({ env: { CLAUDE_CONFIG_DIR: join(out, 'cfg') }, home }), [c, a]);
});

test('projectsDirs: 심볼릭 링크로 같은 폴더가 둘로 보여도 한 번만', () => {
  const home = tmp();
  const a = mk(home, '.claude/projects');
  symlinkSync(join(home, '.claude'), join(home, '.claude-alias'));
  assert.deepEqual(projectsDirs({ env: { CLAUDE_CONFIG_DIR: join(home, '.claude') }, home }), [a]);
});

test('projectsDirs: projects 없는 폴더와 .claude.json 파일은 뺀다', () => {
  const home = tmp();
  mk(home, '.claude-x');
  writeFileSync(join(home, '.claude.json'), '{}');
  const a = mk(home, '.claude/projects');
  assert.deepEqual(projectsDirs({ env: {}, home }), [a]);
  assert.deepEqual(projectsDirs({ env: { CLAUDE_CONFIG_DIR: join(home, 'nope') }, home: join(home, 'none') }), []);
});
