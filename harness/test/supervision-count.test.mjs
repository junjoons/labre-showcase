import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../supervision-count.mjs', import.meta.url));

function makeTree(files) {
  const root = mkdtempSync(join(tmpdir(), 'labre-sup-count-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  return root;
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

test('가짜 트리에서 여덟 항목을 모두 정확히 세고 --json은 한 줄 JSON으로 다시 읽힌다', () => {
  const promptBody = [
    '이건 하지 않아요.',
    '그러지 마요. 쓰지 마세요. 하지 말아요.',
    '그러면 안 돼요. 절대 금지.',
    '그냥 보통 문장.',
  ].join('\n');

  const interactionTs = [
    '/** 주석 */',
    'interface TurnState {',
    '  /** 한 줄 주석 */',
    '  student: string | null;',
    '  nested?: {',
    '    innerA: number;',
    '    innerB: string;',
    '  };',
    '  /* 여러 줄',
    '     주석 */',
    '  done?: boolean;',
    '  // 줄 주석',
    '  count?: number;',
    '}',
    `export const SYSTEM = \`${promptBody}\`;`,
    'export function check(s: string, a: number, b: number) {',
    '  const ratio = a / b / 2;',
    '  const eng = /^[a-z]+$/i;',
    '  const ko1 = /마감|과제/g;',
    '  const ko2 = /[가-힣]+/;',
    '  const str = "/문자열안한글/";',
    '  // /주석안한글/',
    '  log(\'chat.alpha\');',
    '  log(\'chat.alpha\');',
    '  deps.log("chat.beta.one");',
    '  return ratio + (ko1.test(s) && ko2.test(s) && eng.test(s) && str.length ? 1 : 0);',
    '}',
    '',
  ].join('\n');

  const root = makeTree({
    'services/worker/src/interaction/interaction.ts': interactionTs,
    'services/worker/src/interaction/helper.ts': [
      'export const r1 = /알림/;',
      'export const r2 = /공지/;',
      'export const r3 = /출결/;',
      'export const div = (10 / 2) / 5;',
      '',
    ].join('\n'),
    'services/worker/src/interaction/tools/facts.ts': [
      'export const f = /사실/;',
      'log(\'facts.ok\');',
      '',
    ].join('\n'),
    // ① 시험 파일은 줄 수·정규식·사유 코드에서 빠져야 한다
    'services/worker/src/interaction/d187.test.ts': [
      'const t = /시험정규식/;',
      'log(\'test.should_ignore\');',
      'line3',
      'line4',
      '',
    ].join('\n'),
    'services/worker/src/interaction/honesty-d131-turn.test.ts': 'export {};\n',
    'services/worker/src/interaction/date.test.ts': 'export {};\n',
    'services/worker/src/interaction/d1.test.ts': 'export {};\n',
    'services/worker/src/interaction/d1234.test.ts': 'export {};\n',
    'services/worker/src/interaction/d99.ts': 'export const notATest = 1;\n',
    // ③ routines / memory / runner 사유 코드
    'services/worker/src/routines/scheduler.ts': [
      "log('routine.sent');",
      "log('chat.alpha');", // interaction과 중복 -> 한 번만 센다
      '',
    ].join('\n'),
    'services/worker/src/memory/store.ts': "deps.log('memory.saved');\n",
    'services/worker/src/runner/run.ts': "log('runner.done');\n",
    'services/worker/src/runner/run.test.ts': "log('runner.test_only');\n",
    // ④ evals 카드 번호 이름 시험
    'evals/chat/v2/d134.test.ts': 'export {};\n',
    'evals/chat/v2/wake-D455-check.test.ts': 'export {};\n',
    'evals/chat/v2/date.test.ts': 'export {};\n',
    'evals/chat/v2/d200.ts': 'export {};\n',
    // ⑥ templateLines
    'packages/shared/src/templates/answers.ts': 'export const a = 1;\nexport const b = 2;\n',
    'packages/shared/src/templates/answers.test.ts': 'line1\nline2\nline3\nline4\n',
    'packages/shared/src/templates/alerts.ts': 'export const c = 3;\n',
    // ⑦ envSwitches
    'services/worker/src/runtime/worker-env.ts': [
      "export const REQ = ['SUPABASE_URL', 'LABRE_ONE', 'LABRE_TWO'];",
      "// LABRE_ONE 중복은 한 번만",
      "export const OPT = ['LABRE_THREE', 'OTHER_VAR'];",
      '',
    ].join('\n'),
  });

  try {
    const res1 = runCli(['--root', root, '--json']);
    assert.equal(res1.status, 0, res1.stderr);

    // ⑦ --json 출력이 한 줄이고 다시 읽힌다
    const lines = res1.stdout.trimEnd().split('\n');
    assert.equal(lines.length, 1);
    const data1 = JSON.parse(lines[0]);

    assert.equal(typeof data1.at, 'string');
    assert.equal(data1.commit, null);

    // ① interactionLines: interaction.ts(29줄) + helper.ts(4줄) + tools/facts.ts(2줄) + d99.ts(1줄) = 4파일, 36줄
    const interactionTsLines = interactionTs.split('\n').length - 1;
    assert.deepEqual(data1.counts.interactionLines, {
      files: 4,
      lines: interactionTsLines + 4 + 2 + 1,
      interactionTs: interactionTsLines,
    });

    // ② hangulRegex: helper.ts(3) + interaction.ts(2) + tools/facts.ts(1) = 6 (영문 정규식·나눗셈·문자열·주석·시험 제외)
    assert.deepEqual(data1.counts.hangulRegex, {
      total: 6,
      topFiles: [
        { file: 'helper.ts', count: 3 },
        { file: 'interaction.ts', count: 2 },
        { file: 'tools/facts.ts', count: 1 },
      ],
    });

    // ③ reasonCodes: chat.alpha, chat.beta.one, facts.ok, routine.sent, memory.saved, runner.done = 6
    assert.equal(data1.counts.reasonCodes, 6);

    // ④ cardTests: interaction(d187.test.ts, honesty-d131-turn.test.ts = 2), evals(d134.test.ts, wake-D455-check.test.ts = 2)
    assert.deepEqual(data1.counts.cardTests, {
      interaction: 2,
      evals: 2,
    });

    // ⑤ systemPrompt: 글자 수와 금지 표현 6종(않아요·마요·마세요·말아요·안 돼요·금지) 각 1회 = 6
    assert.deepEqual(data1.counts.systemPrompt, {
      chars: promptBody.length,
      prohibitions: 6,
    });

    // ⑥ templateLines: answers.ts(2) + alerts.ts(1) = 2파일, 3줄 (.test.ts 제외)
    assert.deepEqual(data1.counts.templateLines, {
      files: 2,
      lines: 3,
    });

    // ⑦ envSwitches: LABRE_ONE, LABRE_TWO, LABRE_THREE = 3
    assert.equal(data1.counts.envSwitches, 3);

    // ⑧ turnStateFields: student, nested, done, count = 4 (innerA/innerB 제외)
    assert.equal(data1.counts.turnStateFields, 4);

    // 같은 트리에서 두 번 돌리면 at 말고는 같은 값
    const res2 = runCli(['--root', root, '--json']);
    assert.equal(res2.status, 0);
    const data2 = JSON.parse(res2.stdout.trim());
    assert.deepEqual({ ...data2, at: null }, { ...data1, at: null });

    // --json 없으면 사람이 읽는 여덟 줄 표
    const tableRes = runCli(['--root', root]);
    assert.equal(tableRes.status, 0, tableRes.stderr);
    const tableLines = tableRes.stdout.trimEnd().split('\n');
    assert.equal(tableLines.length, 8);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('없는 폴더와 파일은 오류 없이 그 항목만 null로 둔다', () => {
  const root = makeTree({
    'services/worker/src/interaction/only.ts': 'export const x = 1 / 2;\n',
  });

  try {
    const res = runCli(['--root', root, '--json']);
    assert.equal(res.status, 0, res.stderr);
    const data = JSON.parse(res.stdout.trim());
    assert.deepEqual(data.counts.interactionLines, {
      files: 1,
      lines: 1,
      interactionTs: null,
    });
    assert.deepEqual(data.counts.hangulRegex, { total: 0, topFiles: [] });
    assert.equal(data.counts.reasonCodes, 0);
    assert.deepEqual(data.counts.cardTests, { interaction: 0, evals: null });
    assert.equal(data.counts.systemPrompt, null);
    assert.equal(data.counts.templateLines, null);
    assert.equal(data.counts.envSwitches, null);
    assert.equal(data.counts.turnStateFields, null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('완전히 빈 폴더에서도 죽지 않고 모든 항목이 null이다', () => {
  const root = makeTree({});
  try {
    const res = runCli(['--root', root, '--json']);
    assert.equal(res.status, 0, res.stderr);
    const data = JSON.parse(res.stdout.trim());
    assert.equal(data.counts.interactionLines, null);
    assert.equal(data.counts.hangulRegex, null);
    assert.equal(data.counts.reasonCodes, null);
    assert.deepEqual(data.counts.cardTests, { interaction: null, evals: null });
    assert.equal(data.counts.systemPrompt, null);
    assert.equal(data.counts.templateLines, null);
    assert.equal(data.counts.envSwitches, null);
    assert.equal(data.counts.turnStateFields, null);

    const tableRes = runCli(['--root', root]);
    assert.equal(tableRes.status, 0);
    assert.equal(tableRes.stdout.trimEnd().split('\n').length, 8);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('한글 정규식 파일별 위 5개는 내림차순·이름순으로 자르고 나눗셈·템플릿·영문 정규식을 오탐하지 않는다', () => {
  const files = {};
  for (let i = 1; i <= 7; i += 1) {
    const regs = Array.from({ length: i }, (_, k) => `const r${k} = /한글${k}/;`).join('\n');
    files[`services/worker/src/interaction/f${i}.ts`] = `${regs}\nconst a = x / y / z;\nconst t = \`/가짜/ \${/진짜/.test(s)}\`;\n`;
  }
  const root = makeTree(files);
  try {
    const res = runCli(['--root', root, '--json']);
    assert.equal(res.status, 0, res.stderr);
    const { hangulRegex } = JSON.parse(res.stdout.trim()).counts;
    // f1..f7 각각 i + 1개(템플릿 내부 /진짜/ 포함) => 2+3+4+5+6+7+8 = 35
    assert.equal(hangulRegex.total, 35);
    assert.equal(hangulRegex.topFiles.length, 5);
    assert.deepEqual(hangulRegex.topFiles, [
      { file: 'f7.ts', count: 8 },
      { file: 'f6.ts', count: 7 },
      { file: 'f5.ts', count: 6 },
      { file: 'f4.ts', count: 5 },
      { file: 'f3.ts', count: 4 },
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('기본 --root(이 저장소)에서 --json이 한 줄로 나오고 스키마 모양이 맞다', () => {
  const res = runCli(['--json']);
  assert.equal(res.status, 0, res.stderr);
  const lines = res.stdout.trimEnd().split('\n');
  assert.equal(lines.length, 1);
  const data = JSON.parse(lines[0]);
  assert.equal(typeof data.at, 'string');
  assert.ok(data.commit === null || /^[0-9a-f]{4,}$/i.test(data.commit));
  assert.deepEqual(Object.keys(data.counts), [
    'interactionLines',
    'hangulRegex',
    'reasonCodes',
    'cardTests',
    'systemPrompt',
    'templateLines',
    'envSwitches',
    'turnStateFields',
  ]);
});

