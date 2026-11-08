// 어시스턴트 말풍선용 작은 Markdown 파서(D-32). 순수 JS, 의존성 없음.
// 지원: 굵게, 기울임, 인라인 코드, 코드 블록, 제목, 순서·비순서 목록(중첩), http/https 링크.
// 원시 HTML과 이미지는 해석하지 않고 글자로 둔다. 닫히지 않은 표기도 글자 그대로 남긴다.
import type { TextVariant } from '../../theme/textStyle';

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: Inline[] };

export type Block =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'heading'; level: number; children: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: Block[][] }
  | { type: 'code'; lang: string; text: string };

/** 이보다 긴 글은 파싱하지 않고 평문으로 둔다(닫히지 않은 표기의 반복 탐색 비용 상한). */
export const MAX_MARKDOWN_CHARS = 8000;
const MAX_INLINE_DEPTH = 6;
const MAX_LIST_DEPTH = 4;

/** 링크로 열 수 있는 주소만 돌려준다. http와 https만, 공백·제어문자가 들어 있으면 거부. */
export function safeHref(raw: string): string | null {
  const s = raw.trim();
  // eslint-disable-next-line no-control-regex
  if (/[\u0000- \u007f-\u009f]/.test(s)) return null;
  return /^https?:\/\/[^/?#]+/i.test(s) ? s : null;
}

export function headingVariant(level: number): TextVariant {
  return level <= 1 ? 'title2' : level === 2 ? 'headline' : 'bodyStrong';
}

const PUNCT = /[!-/:-@[-`{-~]/;
const isSpace = (c: string | undefined) => c === undefined || /\s/.test(c);
const isWord = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

function push(out: Inline[], text: string) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last?.type === 'text') last.text += text;
  else out.push({ type: 'text', text });
}

/** `[label](dest)`의 끝 위치. 못 읽으면 null. i는 '[' 위치. */
function matchLink(src: string, i: number): { end: number; label: string; dest: string } | null {
  let depth = 0;
  let j = i;
  for (; j < src.length; j++) {
    const c = src[j];
    if (c === '\\') j++;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) break;
  }
  if (j >= src.length || src[j + 1] !== '(') return null;
  let k = j + 2;
  let paren = 1;
  for (; k < src.length; k++) {
    const c = src[k];
    if (c === '\\') k++;
    else if (c === '(') paren++;
    else if (c === ')' && --paren === 0) break;
  }
  if (k >= src.length) return null;
  return { end: k + 1, label: src.slice(i + 1, j), dest: src.slice(j + 2, k) };
}

/** 주소 뒤에 "제목"이 붙을 수 있다. 주소 부분만 돌려준다. */
function destUrl(dest: string): string | null {
  const m = /^\s*(\S+)(?:\s+"[^"]*")?\s*$/.exec(dest);
  return m ? m[1]! : null;
}

/** 열린 표기 다음에서 닫는 표기 위치를 찾는다. 이스케이프와 코드 구간은 건너뛴다. */
function findCloser(src: string, from: number, ch: string, len: number): number {
  for (let j = from; j < src.length; j++) {
    const c = src[j];
    if (c === '\\') {
      j++;
      continue;
    }
    if (c === '`') {
      let n = 1;
      while (src[j + n] === '`') n++;
      const close = src.indexOf('`'.repeat(n), j + n);
      if (close >= 0) j = close + n - 1;
      else j += n - 1;
      continue;
    }
    if (c !== ch) continue;
    let n = 1;
    while (src[j + n] === ch) n++;
    if (len === 2 ? n >= 2 : n === 1) {
      if (!isSpace(src[j - 1]) && (ch === '*' || !isWord(src[j + len]))) return j;
    }
    j += n - 1;
  }
  return -1;
}

export function parseInline(src: string, depth = 0, noLinks = false): Inline[] {
  if (depth > MAX_INLINE_DEPTH) return src ? [{ type: 'text', text: src }] : [];
  const out: Inline[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === '\\' && i + 1 < src.length && PUNCT.test(src[i + 1]!)) {
      push(out, src[i + 1]!);
      i += 2;
    } else if (c === '`') {
      let n = 1;
      while (src[i + n] === '`') n++;
      const close = src.indexOf('`'.repeat(n), i + n);
      if (close < 0) {
        push(out, '`'.repeat(n));
        i += n;
      } else {
        let code = src.slice(i + n, close);
        if (code.length > 1 && code.startsWith(' ') && code.endsWith(' ')) code = code.slice(1, -1);
        out.push({ type: 'code', text: code });
        i = close + n;
      }
    } else if ((c === '[' || (c === '!' && src[i + 1] === '[')) && !noLinks) {
      const bang = c === '!';
      const m = matchLink(src, bang ? i + 1 : i);
      const href = m ? destUrl(m.dest) : null;
      const safe = href ? safeHref(href) : null;
      if (!m) {
        push(out, c);
        i++;
      } else if (bang || !safe) {
        // 이미지와 안전하지 않은 주소는 링크로 만들지 않고 원문 글자로 둔다.
        push(out, src.slice(i, m.end));
        i = m.end;
      } else {
        out.push({ type: 'link', href: safe, children: parseInline(m.label, depth + 1, true) });
        i = m.end;
      }
    } else if (c === '*' || c === '_') {
      let n = 1;
      while (src[i + n] === c) n++;
      const len = n >= 2 ? 2 : 1;
      const prev = src[i - 1];
      const openOk =
        !isSpace(src[i + len]) &&
        (c === '*' || (!isWord(prev) && src[i + len] !== undefined)) &&
        (len === 2 || n === 1);
      const close = openOk ? findCloser(src, i + len, c, len) : -1;
      if (close < 0 || close === i + len) {
        push(out, c.repeat(n));
        i += n;
      } else {
        const children = parseInline(src.slice(i + len, close), depth + 1, noLinks);
        out.push({ type: len === 2 ? 'strong' : 'em', children });
        i = close + len;
      }
    } else {
      push(out, c);
      i++;
    }
  }
  return out;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^`\s]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const ITEM = /^( *)(?:([-*+])|(\d{1,9})[.)])(?: +(.*))?$/;

const indentOf = (l: string) => l.length - l.trimStart().length;

function isBlockStart(line: string): boolean {
  return FENCE.test(line) || HEADING.test(line) || ITEM.test(line);
}

function parseBlocks(lines: string[], depth: number): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1]!;
      const body: string[] = [];
      i++;
      while (
        i < lines.length &&
        !new RegExp(`^ {0,3}${mark[0]}{${mark.length},}\\s*$`).test(lines[i]!)
      )
        body.push(lines[i++]!);
      i++; // 닫는 줄. 닫히지 않았으면 끝까지가 코드다.
      blocks.push({ type: 'code', lang: fence[2] ?? '', text: body.join('\n') });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading && heading[2]) {
      blocks.push({
        type: 'heading',
        level: heading[1]!.length,
        children: parseInline(heading[2]),
      });
      i++;
      continue;
    }
    const first = ITEM.exec(line);
    if (first && first[1]!.length <= 3) {
      const ordered = first[3] !== undefined;
      const base = first[1]!.length;
      const items: Block[][] = [];
      while (i < lines.length) {
        const cur = lines[i]!;
        const m = ITEM.exec(cur);
        if (!m || m[1]!.length > base + 1 || (m[3] !== undefined) !== ordered) break;
        let text = (m[4] ?? '').trim();
        const sub: string[] = [];
        i++;
        while (i < lines.length) {
          const next = lines[i]!;
          if (!next.trim()) {
            // 빈 줄 뒤에도 같은 목록이 이어지면 한 목록으로 본다.
            let k = i;
            while (k < lines.length && !lines[k]!.trim()) k++;
            const after = k < lines.length ? lines[k]! : null;
            if (after && indentOf(after) > base) {
              sub.push(...lines.slice(i, k));
              i = k;
              continue;
            }
            break;
          }
          const nm = ITEM.exec(next);
          if (indentOf(next) > base + 1) {
            if (!sub.length && !nm && !FENCE.test(next)) text += '\n' + next.trim();
            else sub.push(next);
            i++;
          } else if (nm || isBlockStart(next)) break;
          else if (!sub.length) {
            text += '\n' + next.trim();
            i++;
          } else break;
        }
        const body: Block[] = [{ type: 'paragraph', children: parseInline(text) }];
        if (sub.length) {
          const cut = indentOf(sub.find((l) => l.trim()) ?? '');
          const rest = sub.map((l) => l.slice(Math.min(cut, indentOf(l))));
          if (depth < MAX_LIST_DEPTH) body.push(...parseBlocks(rest, depth + 1));
          else
            body.push({
              type: 'paragraph',
              children: [{ type: 'text', text: rest.join('\n').trim() }],
            });
        }
        items.push(body);
        // 같은 목록의 다음 항목 사이 빈 줄은 건너뛴다.
        let k = i;
        while (k < lines.length && !lines[k]!.trim()) k++;
        const peek = k < lines.length ? ITEM.exec(lines[k]!) : null;
        if (peek && peek[1]!.length <= base + 1 && (peek[3] !== undefined) === ordered) i = k;
      }
      blocks.push({
        type: 'list',
        ordered,
        start: ordered ? Number(first[3]) : 1,
        items,
      });
      continue;
    }
    const para: string[] = [line.trim()];
    i++;
    while (i < lines.length && lines[i]!.trim() && !isBlockStart(lines[i]!))
      para.push(lines[i++]!.trim());
    blocks.push({ type: 'paragraph', children: parseInline(para.join('\n')) });
  }
  return blocks;
}

export function parseMarkdown(text: string): Block[] {
  const src = text.replace(/\r\n?/g, '\n').replace(/^( *)\t/gm, '$1    ');
  if (!src.trim()) return [];
  if (src.length > MAX_MARKDOWN_CHARS)
    return [{ type: 'paragraph', children: [{ type: 'text', text: src }] }];
  return parseBlocks(src.split('\n'), 0);
}
