#!/usr/bin/env node
// 기저 실험 7/7 감독 장치 계량기: 대화 처리 코드에 쌓인 감독 장치 여덟 항목을 세어 JSON 한 줄 또는 여덟 줄 표로 낸다.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const HANGUL_RE = /[\uAC00-\uD7A3\u3131-\u318E\u1100-\u11FF]/;
const PROHIBITION_RE = /않아요|마요|마세요|말아요|안 돼요|금지/g;
const CARD_TEST_RE = /(?:^|[^a-zA-Z0-9])[dD]\d{2,3}(?=$|[^a-zA-Z0-9])/;
const TEST_FILE_RE = /\.test\.[mc]?[jt]sx?$/;
const REASON_CODE_RE = /\blog\(\s*(['"])([A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+)\1/g;
const LABRE_ENV_RE = /\bLABRE_[A-Z0-9_]+\b/g;

const REGEX_KEYWORDS = new Set([
  'return',
  'case',
  'throw',
  'in',
  'of',
  'typeof',
  'void',
  'delete',
  'yield',
  'await',
  'new',
  'else',
  'do',
  'export',
  'default',
  'instanceof',
]);
const CONTROL_PARENS = new Set(['if', 'while', 'for', 'with']);

function cmpStr(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isDir(p) {
  try {
    return existsSync(p) && statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function isFile(p) {
  try {
    return existsSync(p) && statSync(p).isFile();
  } catch {
    return false;
  }
}

function walkFiles(dir) {
  if (!isDir(dir)) return null;
  const out = [];
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    const entries = readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      const full = join(cur, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile()) out.push(full);
    }
  }
  out.sort(cmpStr);
  return out;
}

export function countLines(text) {
  if (text.length === 0) return 0;
  const parts = text.split('\n');
  return text.endsWith('\n') ? parts.length - 1 : parts.length;
}

/** JS/TS 소스에서 슬래시로 싼 정규식 리터럴 중 한글이 든 것만 센다(주석·문자열·템플릿 본문·나눗셈 제외). */
export function countHangulRegex(source) {
  let count = 0;
  let i = 0;
  const n = source.length;
  let canRegex = true;
  let lastIdent = '';
  const parenStack = [];
  const templateStack = []; // 각 항목은 ${ ... } 안의 중첩 '{' 깊이

  function scanTemplate() {
    while (i < n) {
      const ch = source[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '`') {
        i += 1;
        canRegex = false;
        lastIdent = '';
        return;
      }
      if (ch === '$' && source[i + 1] === '{') {
        i += 2;
        templateStack.push(0);
        canRegex = true;
        lastIdent = '';
        return;
      }
      i += 1;
    }
  }

  while (i < n) {
    const ch = source[i];

    // 공백
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      i += 1;
      continue;
    }

    // 한 줄 주석
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }

    // 여러 줄 주석
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }

    // 문자열 리터럴
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      while (i < n) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      canRegex = false;
      lastIdent = '';
      continue;
    }

    // 템플릿 리터럴
    if (ch === '`') {
      i += 1;
      scanTemplate();
      continue;
    }

    // 슬래시: 정규식 리터럴 또는 나눗셈
    if (ch === '/') {
      if (canRegex && source[i + 1] !== '=') {
        let j = i + 1;
        let inClass = false;
        let closed = false;
        while (j < n) {
          const c = source[j];
          if (c === '\n' || c === '\r') break;
          if (c === '\\') {
            j += 2;
            continue;
          }
          if (c === '[') {
            inClass = true;
            j += 1;
            continue;
          }
          if (c === ']' && inClass) {
            inClass = false;
            j += 1;
            continue;
          }
          if (c === '/' && !inClass) {
            closed = true;
            break;
          }
          j += 1;
        }
        if (closed) {
          const body = source.slice(i + 1, j);
          if (HANGUL_RE.test(body)) count += 1;
          i = j + 1;
          while (i < n && /[a-z]/.test(source[i])) i += 1;
          canRegex = false;
          lastIdent = '';
          continue;
        }
      }
      i += 1;
      canRegex = true;
      lastIdent = '';
      continue;
    }

    // 식별자·키워드
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < n && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      const word = source.slice(start, i);
      canRegex = REGEX_KEYWORDS.has(word);
      lastIdent = word;
      continue;
    }

    // 숫자
    if (/[0-9]/.test(ch)) {
      i += 1;
      while (i < n && /[0-9a-zA-Z_.]/.test(source[i])) i += 1;
      canRegex = false;
      lastIdent = '';
      continue;
    }

    // 괄호·중괄호·대괄호
    if (ch === '(') {
      parenStack.push(CONTROL_PARENS.has(lastIdent));
      i += 1;
      canRegex = true;
      lastIdent = '';
      continue;
    }
    if (ch === ')') {
      const wasControl = parenStack.pop() ?? false;
      i += 1;
      canRegex = wasControl;
      lastIdent = '';
      continue;
    }
    if (ch === '{') {
      if (templateStack.length > 0) templateStack[templateStack.length - 1] += 1;
      i += 1;
      canRegex = true;
      lastIdent = '';
      continue;
    }
    if (ch === '}') {
      i += 1;
      if (templateStack.length > 0) {
        if (templateStack[templateStack.length - 1] === 0) {
          templateStack.pop();
          scanTemplate();
          continue;
        }
        templateStack[templateStack.length - 1] -= 1;
      }
      canRegex = true;
      lastIdent = '';
      continue;
    }
    if (ch === '[') {
      i += 1;
      canRegex = true;
      lastIdent = '';
      continue;
    }
    if (ch === ']') {
      i += 1;
      canRegex = false;
      lastIdent = '';
      continue;
    }

    // 점(.)과 증감 연산자
    if (ch === '.') {
      i += 1;
      canRegex = false;
      lastIdent = '';
      continue;
    }
    if ((ch === '+' && source[i + 1] === '+') || (ch === '-' && source[i + 1] === '-')) {
      i += 2;
      canRegex = false;
      lastIdent = '';
      continue;
    }

    // 그 밖의 연산자·구분자
    i += 1;
    canRegex = true;
    lastIdent = '';
  }

  return count;
}

export function extractSystemPrompt(source) {
  const m = /\bexport\s+const\s+SYSTEM\s*=\s*`/.exec(source);
  if (!m) return null;
  const start = m.index + m[0].length;
  let i = start;
  const n = source.length;
  let braceDepth = 0;
  let inExpr = false;
  while (i < n) {
    const ch = source[i];
    if (!inExpr) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '$' && source[i + 1] === '{') {
        inExpr = true;
        braceDepth = 1;
        i += 2;
        continue;
      }
      if (ch === '`') {
        const body = source.slice(start, i);
        const prohibitions = (body.match(PROHIBITION_RE) ?? []).length;
        return { chars: body.length, prohibitions };
      }
      i += 1;
    } else {
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        i += 1;
        while (i < n) {
          if (source[i] === '\\') {
            i += 2;
            continue;
          }
          if (source[i] === q) {
            i += 1;
            break;
          }
          i += 1;
        }
        continue;
      }
      if (ch === '{') braceDepth += 1;
      else if (ch === '}') {
        braceDepth -= 1;
        if (braceDepth === 0) inExpr = false;
      }
      i += 1;
    }
  }
  return null;
}

export function countTurnStateFields(source) {
  const m = /\binterface\s+TurnState\b[^{]*\{/.exec(source);
  if (!m) return null;
  let i = m.index + m[0].length;
  const n = source.length;
  let braceDepth = 1;
  let parenDepth = 0;
  let bracketDepth = 0;
  let topLevel = '';

  while (i < n && braceDepth > 0) {
    const ch = source[i];
    // 주석 건너뛰기
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    // 문자열 건너뛰기
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i += 1;
      while (i < n) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === q) {
          i += 1;
          break;
        }
        i += 1;
      }
      if (braceDepth === 1 && parenDepth === 0 && bracketDepth === 0) topLevel += ' ';
      continue;
    }
    if (ch === '{') {
      braceDepth += 1;
      i += 1;
      continue;
    }
    if (ch === '}') {
      braceDepth -= 1;
      i += 1;
      if (braceDepth === 1 && parenDepth === 0 && bracketDepth === 0) topLevel += ' ';
      continue;
    }
    if (ch === '(') {
      parenDepth += 1;
      i += 1;
      continue;
    }
    if (ch === ')') {
      if (parenDepth > 0) parenDepth -= 1;
      i += 1;
      continue;
    }
    if (ch === '[') {
      bracketDepth += 1;
      i += 1;
      continue;
    }
    if (ch === ']') {
      if (bracketDepth > 0) bracketDepth -= 1;
      i += 1;
      continue;
    }

    if (braceDepth === 1 && parenDepth === 0 && bracketDepth === 0) {
      topLevel += ch;
    }
    i += 1;
  }

  if (braceDepth !== 0) return null;

  let fields = 0;
  for (const part of topLevel.split(/[;\n]/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (/^(?:readonly\s+)?[A-Za-z_$][\w$]*\??\s*:/.test(trimmed)) {
      fields += 1;
    }
  }
  return fields;
}

function gitShortCommit(root) {
  const res = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (res.status !== 0) return null;
  const hash = (res.stdout ?? '').trim();
  return hash || null;
}

function countTsDir(dir) {
  const all = walkFiles(dir);
  if (all === null) return null;
  const tsFiles = all.filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  let lines = 0;
  for (const f of tsFiles) {
    lines += countLines(readFileSync(f, 'utf8'));
  }
  return { files: tsFiles.length, lines, tsFiles };
}

function countCardTestsInDir(dir) {
  const all = walkFiles(dir);
  if (all === null) return null;
  let count = 0;
  for (const f of all) {
    const name = basename(f);
    if (TEST_FILE_RE.test(name) && CARD_TEST_RE.test(name)) {
      count += 1;
    }
  }
  return count;
}

export function countSupervision(root = DEFAULT_ROOT) {
  const absRoot = resolve(root);
  const interactionDir = join(absRoot, 'services/worker/src/interaction');
  const interactionTsPath = join(interactionDir, 'interaction.ts');
  const interactionSource = isFile(interactionTsPath) ? readFileSync(interactionTsPath, 'utf8') : null;

  // ① interactionLines & ② hangulRegex
  const interactionWalk = countTsDir(interactionDir);
  let interactionLines = null;
  let hangulRegex = null;
  if (interactionWalk !== null) {
    interactionLines = {
      files: interactionWalk.files,
      lines: interactionWalk.lines,
      interactionTs: interactionSource === null ? null : countLines(interactionSource),
    };
    const perFile = [];
    let total = 0;
    for (const f of interactionWalk.tsFiles) {
      const c = countHangulRegex(readFileSync(f, 'utf8'));
      total += c;
      if (c > 0) {
        perFile.push({ file: relative(interactionDir, f).replace(/\\/g, '/'), count: c });
      }
    }
    perFile.sort((a, b) => b.count - a.count || cmpStr(a.file, b.file));
    hangulRegex = { total, topFiles: perFile.slice(0, 5) };
  }

  // ③ reasonCodes
  const reasonDirs = ['interaction', 'routines', 'memory', 'runner'].map((d) =>
    join(absRoot, 'services/worker/src', d),
  );
  let anyReasonDir = false;
  const reasonSet = new Set();
  for (const d of reasonDirs) {
    const files = walkFiles(d);
    if (files === null) continue;
    anyReasonDir = true;
    for (const f of files) {
      if (!f.endsWith('.ts') || f.endsWith('.test.ts')) continue;
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(REASON_CODE_RE)) {
        reasonSet.add(m[2]);
      }
    }
  }
  const reasonCodes = anyReasonDir ? reasonSet.size : null;

  // ④ cardTests
  const cardTests = {
    interaction: countCardTestsInDir(interactionDir),
    evals: countCardTestsInDir(join(absRoot, 'evals')),
  };

  // ⑤ systemPrompt
  const systemPrompt = interactionSource === null ? null : extractSystemPrompt(interactionSource);

  // ⑥ templateLines
  const templateWalk = countTsDir(join(absRoot, 'packages/shared/src/templates'));
  const templateLines = templateWalk === null ? null : { files: templateWalk.files, lines: templateWalk.lines };

  // ⑦ envSwitches
  const workerEnvPath = join(absRoot, 'services/worker/src/runtime/worker-env.ts');
  let envSwitches = null;
  if (isFile(workerEnvPath)) {
    const matches = readFileSync(workerEnvPath, 'utf8').match(LABRE_ENV_RE) ?? [];
    envSwitches = new Set(matches).size;
  }

  // ⑧ turnStateFields
  const turnStateFields = interactionSource === null ? null : countTurnStateFields(interactionSource);

  return {
    at: new Date().toISOString(),
    commit: gitShortCommit(absRoot),
    counts: {
      interactionLines,
      hangulRegex,
      reasonCodes,
      cardTests,
      systemPrompt,
      templateLines,
      envSwitches,
      turnStateFields,
    },
  };
}

export function formatTable(report) {
  const c = report.counts;
  const fmtInteraction =
    c.interactionLines === null
      ? 'null'
      : `${c.interactionLines.files} files, ${c.interactionLines.lines} lines (interaction.ts: ${c.interactionLines.interactionTs ?? 'null'})`;
  const fmtHangul =
    c.hangulRegex === null
      ? 'null'
      : `${c.hangulRegex.total}${c.hangulRegex.topFiles.length > 0 ? ` (top: ${c.hangulRegex.topFiles.map((x) => `${x.file}:${x.count}`).join(', ')})` : ''}`;
  const fmtReason = c.reasonCodes === null ? 'null' : String(c.reasonCodes);
  const fmtCard = `interaction ${c.cardTests.interaction ?? 'null'}, evals ${c.cardTests.evals ?? 'null'}`;
  const fmtPrompt =
    c.systemPrompt === null
      ? 'null'
      : `${c.systemPrompt.chars} chars, ${c.systemPrompt.prohibitions} prohibitions`;
  const fmtTemplate =
    c.templateLines === null ? 'null' : `${c.templateLines.files} files, ${c.templateLines.lines} lines`;
  const fmtEnv = c.envSwitches === null ? 'null' : String(c.envSwitches);
  const fmtTurn = c.turnStateFields === null ? 'null' : String(c.turnStateFields);

  return [
    `interactionLines : ${fmtInteraction}`,
    `hangulRegex      : ${fmtHangul}`,
    `reasonCodes      : ${fmtReason}`,
    `cardTests        : ${fmtCard}`,
    `systemPrompt     : ${fmtPrompt}`,
    `templateLines    : ${fmtTemplate}`,
    `envSwitches      : ${fmtEnv}`,
    `turnStateFields  : ${fmtTurn}`,
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  let root = DEFAULT_ROOT;
  let asJson = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--json') {
      asJson = true;
    } else if (argv[i] === '--root') {
      if (!argv[i + 1]) {
        console.error('사용법: node harness/supervision-count.mjs [--root <저장소 경로>] [--json]');
        process.exit(2);
      }
      root = argv[i + 1];
      i += 1;
    } else {
      console.error(`알 수 없는 인자: ${argv[i]}`);
      process.exit(2);
    }
  }
  const report = countSupervision(root);
  console.log(asJson ? JSON.stringify(report) : formatTable(report));
}
