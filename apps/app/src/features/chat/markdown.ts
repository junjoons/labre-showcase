// 어시스턴트 말풍선용 작은 Markdown 파서(D-32). 순수 JS, 의존성 없음.
// 지원: 굵게, 기울임, 인라인 코드, 코드 블록, 제목, 순서·비순서 목록(중첩), http/https 링크,
// 구분 칩('### <표시> <이름>' 줄과 지금 서버 글의 '[머리]' 줄, D-194).
// 원시 HTML과 이미지는 해석하지 않고 글자로 둔다. 닫히지 않은 표기도 글자 그대로 남긴다.
import {
  parseChipLine,
  parseLegacyHead,
  type ChipKey,
} from '../../../../../packages/shared/src/templates/chips';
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
  | { type: 'code'; lang: string; text: string }
  | { type: 'chip'; key: ChipKey; label: string; count: number | null };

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

/** 대화 말풍선 기본 본문 단계(17/24) */
export const CHAT_BODY_VARIANT: TextVariant = 'chatBody';
/** 대화 말풍선 굵은 본문·제목 단계(17/24, 600) */
export const CHAT_STRONG_VARIANT: TextVariant = 'chatBodyStrong';

/** 대화 안 마크다운 제목은 어떤 단계든 17pt(chatBodyStrong)를 넘지 않는다. */
export function headingVariant(_level: number): TextVariant {
  return CHAT_STRONG_VARIANT;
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
const ITEM = /^( *)(?:([-*+])|(\d{1,9})[.)])(?: +(.*))?$|^( *)(•) +(.*)$/;

type ItemMatch = [string, string, string | undefined, string | undefined, string | undefined];

/** 목록 줄이면 [줄, 들여쓰기, 글머리, 번호, 본문]. '• '는 빈칸이 꼭 있어야 글머리다. */
function item(line: string): ItemMatch | null {
  const m = ITEM.exec(line);
  if (!m) return null;
  return m[6] !== undefined
    ? [m[0], m[5]!, m[6], undefined, m[7]]
    : [m[0], m[1]!, m[2], m[3], m[4]];
}

const indentOf = (l: string) => l.length - l.trimStart().length;

function isBlockStart(line: string): boolean {
  return FENCE.test(line) || HEADING.test(line) || ITEM.test(line);
}

/** 제목 줄 하나. 옛 앱은 칩 줄도 이 경로로 그린다(level 3 = chatBodyStrong). */
export function parseHeading(line: string): { level: number; children: Inline[] } | null {
  const m = HEADING.exec(line);
  return m && m[2] ? { level: m[1]!.length, children: parseInline(m[2]) } : null;
}

const listOf = (lines: string[]): Block => ({
  type: 'list',
  ordered: false,
  start: 1,
  items: lines.map((l) => [{ type: 'paragraph', children: parseInline(l) }]),
});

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
    const heading = parseHeading(line);
    if (heading) {
      const chip = parseChipLine(line);
      blocks.push(chip ? { type: 'chip', ...chip } : { type: 'heading', ...heading });
      i++;
      continue;
    }
    const first = item(line);
    if (first && first[1]!.length <= 3) {
      const ordered = first[3] !== undefined;
      const base = first[1]!.length;
      const items: Block[][] = [];
      while (i < lines.length) {
        const cur = lines[i]!;
        const m = item(cur);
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
          const nm = item(next);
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
        const peek = k < lines.length ? item(lines[k]!) : null;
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
    // 지금 서버 마감 글: 문단 첫 줄 '[머리]' + 항목 줄들 → 칩 + 글머리 목록
    const head = parseLegacyHead(para[0]!);
    if (head) {
      blocks.push({ type: 'chip', ...head });
      if (para.length > 1) blocks.push(listOf(para.slice(1)));
      continue;
    }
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

/** 문단 글을 줄 배열로(줄 사이를 띄워 그린다). 줄을 넘는 서식은 줄마다 같은 서식으로 나눠 감싼다. */
export function paragraphLines(nodes: Inline[]): Inline[][] {
  const lines: Inline[][] = [[]];
  for (const n of nodes) {
    if (n.type === 'text' || n.type === 'code') {
      n.text.split('\n').forEach((part, k) => {
        if (k > 0) lines.push([]);
        if (part) lines[lines.length - 1]!.push({ ...n, text: part });
      });
    } else {
      paragraphLines(n.children).forEach((part, k) => {
        if (k > 0) lines.push([]);
        if (part.length) lines[lines.length - 1]!.push({ ...n, children: part });
      });
    }
  }
  return lines;
}

/** 넓은 말풍선(대화 줄 폭 전부)으로 그릴 글인가: 목록·칩·제목·코드 블록, 세 줄 이상 문단, 블록 3개 이상. */
export function isRich(blocks: Block[]): boolean {
  if (blocks.length >= 3) return true;
  return blocks.some((b) =>
    b.type === 'paragraph' ? paragraphLines(b.children).length >= 3 : true,
  );
}

function inlineText(nodes: Inline[]): string | null {
  let out = '';
  for (const n of nodes) {
    if (n.type === 'link') return null;
    if (n.type === 'text' || n.type === 'code') out += n.text;
    else {
      const inner = inlineText(n.children);
      if (inner === null) return null;
      out += inner;
    }
  }
  return out;
}

function blockLines(blocks: Block[]): string[] | null {
  const lines: string[] = [];
  for (const b of blocks) {
    if (b.type === 'list') {
      for (const item of b.items) {
        const inner = blockLines(item);
        if (inner === null) return null;
        lines.push(...inner);
      }
      continue;
    }
    const text =
      b.type === 'paragraph' || b.type === 'heading'
        ? inlineText(b.children)
        : b.type === 'code'
          ? b.text
          : b.label;
    if (text === null) return null;
    lines.push(text);
  }
  return lines;
}

/**
 * 말풍선을 VoiceOver가 한 번에 읽을 글(D-236: 묶은 말풍선도 한 덩어리로). 링크가 있으면 null이라
 * 문단별 요소로 두어 링크를 따로 누를 수 있게 한다.
 */
export function a11yText(blocks: Block[]): string | null {
  const lines = blockLines(blocks);
  return lines && lines.length > 0 ? lines.join('\n') : null;
}
