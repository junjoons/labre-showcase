// 서버가 보내는 마감 목록 글(packages/shared/src/templates/answers.ts의 deadlineListText)을
// 대화 카드 데이터로 읽는 순수 함수(D-491). 읽지 못하면 null을 돌려 말풍선 글로 남긴다.
import {
  CHIPS,
  parseChipLine,
  type ChipKey,
} from '../../../../../../packages/shared/src/templates/chips';
import type { TagTone } from '../../../components/display';
import { safeHref } from '../markdown';

export interface DeadlineListItem {
  title: string;
  url: string | null;
  course: string | null;
  dueText: string | null;
  dday: string | null;
  tags: string[];
}

export interface DeadlineListSection {
  /** null이면 칩 줄 없이 항목만 있는 구역(예: 과목 하나만 물은 답·먼 날짜 단일 목록·과목 없는 항목) */
  key: ChipKey | null;
  label: string | null;
  count: number | null;
  items: DeadlineListItem[];
}

export interface ParsedDeadlineList {
  sections: DeadlineListSection[];
  footer: string[];
}

export interface DeadlineRowView {
  time: string;
  chip: { label: string; tone: TagTone } | null;
  subline: string;
}

const unescapeMarkdown = (s: string): string => s.replace(/\\([!-/:-@[-`{-~])/g, '$1');

const DUE_FUTURE_RE =
  /^\d{1,2}\/\d{1,2}\([일월화수목금토]\) 열림 ~ \d{1,2}\/\d{1,2}\([일월화수목금토]\)(?: \d{2}:\d{2})?$/;
const DDAY_RE = /^D-(?:day|\d+)$/;
const VIDEO_MINUTES_RE = /^영상 \d+분$/;
const HEADING_RE = /^ {0,3}#{1,6}[ \t]+/;
const FENCE_RE = /^(?:`{3,}|~{3,})/;
const OTHER_LIST_RE = /^(?:[*+] |\d{1,9}[.)] |• )/;
const BUNDLE_HEAD_RE = /^(?:(.+) )?출결 영상 (\d+)개 \(/;

const isDuePart = (s: string): boolean => s.startsWith('~') || DUE_FUTURE_RE.test(s);
const isKnownTag = (s: string): boolean =>
  s === '새로' || s === '오늘 열림' || VIDEO_MINUTES_RE.test(s);

/** `[label](dest)`의 끝 위치. 못 읽으면 null. */
function matchLink(src: string, i: number): { end: number; label: string; dest: string } | null {
  if (src[i] !== '[') return null;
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

/** `i` 위치의 `(`에 짝이 맞는 닫는 `)` 위치(이스케이프 건너뜀). 못 찾으면 -1. */
function findMatchingParen(src: string, openIdx: number): number {
  if (src[openIdx] !== '(') return -1;
  let depth = 1;
  for (let i = openIdx + 1; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

interface ParsedTail {
  course: string | null;
  dueText: string;
  dday: string | null;
  tags: string[];
}

function parseTail(tailStr: string, allowCourse: boolean): ParsedTail | null {
  const parts = tailStr.split(' · ').map((p) => p.trim());
  if (parts.some((p) => !p)) return null;
  const dueIdx = parts.findIndex(isDuePart);
  if (dueIdx < 0) return null;

  let course: string | null = null;
  if (dueIdx > 0) {
    if (!allowCourse) return null;
    const courseParts = parts.slice(0, dueIdx);
    if (
      courseParts.some(
        (p) => p.startsWith('~') || p.startsWith('D-') || p === '지났어요' || isKnownTag(p),
      )
    ) {
      return null;
    }
    course = unescapeMarkdown(courseParts.join(' · '));
  }

  let dday: string | null = null;
  const tags: string[] = [];
  for (let i = dueIdx + 1; i < parts.length; i++) {
    const p = parts[i]!;
    if (DDAY_RE.test(p) || p === '지났어요') {
      if (dday !== null) return null;
      dday = p;
    } else if (isKnownTag(p)) {
      tags.push(p);
    } else {
      return null;
    }
  }

  return { course, dueText: parts[dueIdx]!, dday, tags };
}

function splitBundleLinks(src: string): string[] {
  const out: string[] = [];
  let start = 0;
  let bracket = 0;
  let paren = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (c === '[') bracket++;
    else if (c === ']' && bracket > 0) bracket--;
    else if (c === '(') paren++;
    else if (c === ')' && paren > 0) paren--;
    else if (bracket === 0 && paren === 0 && src.startsWith(' · ', i)) {
      out.push(src.slice(start, i));
      i += 2;
      start = i + 1;
    }
  }
  out.push(src.slice(start));
  return out;
}

/** 묶음 줄: `[과목 ]출결 영상 N개 (~마감 · D-n): [제목](주소) · …` → 개별 항목 배열 */
function parseBundleLine(body: string): DeadlineListItem[] | null {
  const m = BUNDLE_HEAD_RE.exec(body);
  if (!m) return null;
  const openIdx = m[0].length - 1;
  const closeIdx = findMatchingParen(body, openIdx);
  if (closeIdx < 0 || !body.startsWith(': ', closeIdx + 1)) return null;

  const tail = parseTail(body.slice(openIdx + 1, closeIdx), false);
  if (!tail) return null;

  const course = m[1] ? unescapeMarkdown(m[1].trim()) : null;
  const linksStr = body.slice(closeIdx + 3).trim();
  if (!linksStr) return null;

  const segments = splitBundleLinks(linksStr);
  const items: DeadlineListItem[] = [];
  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg) return null;
    let title: string;
    let url: string | null = null;
    if (seg.startsWith('[')) {
      const link = matchLink(seg, 0);
      if (link && link.end === seg.length) {
        title = unescapeMarkdown(link.label).trim();
        url = safeHref(link.dest);
      } else {
        title = unescapeMarkdown(seg).trim();
      }
    } else {
      title = unescapeMarkdown(seg).trim();
    }
    if (!title) return null;
    items.push({
      title,
      url,
      course,
      dueText: tail.dueText,
      dday: tail.dday,
      tags: ['출결 영상', ...tail.tags],
    });
  }
  return items.length > 0 ? items : null;
}

/** 항목 줄: `[(예정) ][제목](링크) (꼬리)` 또는 `[(예정) ]제목 (꼬리)` */
function parseItemLine(body: string): DeadlineListItem | null {
  let rest = body;
  const prefixTags: string[] = [];
  if (rest.startsWith('(예정) ')) {
    prefixTags.push('예정');
    rest = rest.slice('(예정) '.length);
  }
  if (!rest) return null;

  let title: string;
  let url: string | null = null;
  let tailStr: string;

  const link = rest.startsWith('[') ? matchLink(rest, 0) : null;
  if (link) {
    const after = rest.slice(link.end);
    if (!after.startsWith(' (') || findMatchingParen(after, 1) !== after.length - 1) return null;
    title = unescapeMarkdown(link.label).trim();
    url = safeHref(link.dest);
    tailStr = after.slice(2, -1);
  } else {
    if (!rest.endsWith(')')) return null;
    let depth = 0;
    let tailOpen = -1;
    for (let i = 0; i < rest.length; i++) {
      const c = rest[i];
      if (c === '\\') {
        i++;
        continue;
      }
      if (c === '(') {
        if (depth === 0) tailOpen = i;
        depth++;
      } else if (c === ')') {
        depth--;
        if (depth < 0) return null;
        if (depth === 0 && i < rest.length - 1) tailOpen = -1;
      }
    }
    if (depth !== 0 || tailOpen <= 1 || rest[tailOpen - 1] !== ' ') return null;
    title = unescapeMarkdown(rest.slice(0, tailOpen - 1)).trim();
    tailStr = rest.slice(tailOpen + 1, -1);
  }

  if (!title) return null;
  const tail = parseTail(tailStr, true);
  if (!tail) return null;

  return {
    title,
    url,
    course: tail.course,
    dueText: tail.dueText,
    dday: tail.dday,
    tags: [...prefixTags, ...tail.tags],
  };
}

/**
 * 서버의 deadlineListText 글을 구역 + 항목 + 꼬리 줄 구조로 읽는다.
 * 항목 줄이 하나도 없거나 알 수 없는 마크다운·글머리 모양이 있으면 null을 돌려 말풍선으로 남긴다(글 손실 방지).
 */
export function parseDeadlineList(body: string): ParsedDeadlineList | null {
  if (!body || !body.trim()) return null;
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  const sections: DeadlineListSection[] = [];
  const footer: string[] = [];
  let current: DeadlineListSection | null = null;
  let afterBlank = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      afterBlank = true;
      continue;
    }

    const chip = parseChipLine(trimmed);
    if (chip) {
      current = { key: chip.key, label: chip.label, count: chip.count, items: [] };
      sections.push(current);
      afterBlank = false;
      continue;
    }

    if (HEADING_RE.test(rawLine) || FENCE_RE.test(trimmed) || OTHER_LIST_RE.test(trimmed)) {
      return null;
    }

    if (trimmed.startsWith('- ')) {
      const content = trimmed.slice(2);
      const parsed =
        parseBundleLine(content) ??
        (() => {
          const one = parseItemLine(content);
          return one ? [one] : null;
        })();
      if (!parsed) return null;

      if (!current || (afterBlank && current.key !== null && current.items.length > 0)) {
        current = { key: null, label: null, count: null, items: [] };
        sections.push(current);
      }
      current.items.push(...parsed);
      afterBlank = false;
      continue;
    }

    footer.push(trimmed);
    current = null;
    afterBlank = false;
  }

  if (sections.length === 0) return null;
  if (sections.some((s) => s.items.length === 0)) return null;
  return { sections, footer };
}

/** dueText에서 오른쪽 열에 놓을 시각(HH:MM)과 왼쪽 보조 줄에 놓을 날짜 부분을 가른다. */
function splitDueText(dueText: string | null): { date: string; time: string } {
  if (!dueText) return { date: '', time: '' };
  const clean = dueText.startsWith('~') ? dueText.slice(1) : dueText;
  const m = /^(.*) (\d{2}:\d{2})$/.exec(clean);
  if (m) return { date: m[1]!, time: m[2]! };
  return { date: clean, time: '' };
}

/** D-day 칩 색 규칙: D-day·D-0·D-1·지났어요는 dday 색, 그 밖은 회색(fill). */
export function deadlineListChip(dday: string | null): { label: string; tone: TagTone } | null {
  if (!dday) return null;
  const urgent = dday === 'D-day' || dday === 'D-0' || dday === 'D-1' || dday === '지났어요';
  return { label: dday, tone: urgent ? 'dday' : 'fill' };
}

/** 한 항목을 카드 줄의 왼쪽 보조 줄(과목·날짜·태그)과 오른쪽 열(시각·칩)로 정리한다. */
export function deadlineRowView(
  item: DeadlineListItem,
  sectionKey: ChipKey | null,
): DeadlineRowView {
  const { date, time } = splitDueText(item.dueText);
  const showDate =
    Boolean(date) &&
    ((sectionKey !== 'today' && sectionKey !== 'tomorrow') || date.includes('열림 ~'));
  const tags = sectionKey === 'video' ? item.tags.filter((t) => t !== '출결 영상') : item.tags;
  const subParts = [item.course, showDate ? date : null, ...tags].filter((v): v is string =>
    Boolean(v),
  );
  return {
    time,
    chip: deadlineListChip(item.dday),
    subline: subParts.join(' · '),
  };
}

export type DeadlineStatusKind = 'od' | 'today' | 'tomorrow' | 'plain';

export interface DeadlineListRow {
  title: string;
  url: string | null;
  /** 제목 아래 보조 줄(과목·태그). 값이 없으면 빈 글 */
  sub: string;
  /** 오른쪽 위 시각 글('오늘 23:59' · '12/12(토) 23:59') */
  time: string;
  status: { label: string; kind: DeadlineStatusKind } | null;
}

export interface DeadlineListGroup {
  key: ChipKey | null;
  label: string | null;
  count: number | null;
  rows: DeadlineListRow[];
}

export interface DeadlineListView {
  /** 날짜 구역뿐인 목록(마감일 기준)이면 구역 머리 없이 한 묶음으로 편다 */
  flat: boolean;
  /** 카드 머리줄 건수 = 보이는 줄 + '외 N건'의 N */
  headerCount: number;
  /** 카드 머리줄 글('이번 주 마감 5건'). 다음 마감 미리보기는 기간이 아니라 이름을 붙이지 않는다 */
  headerText: string;
  groups: DeadlineListGroup[];
}

/** D-day 글을 상태 표시로. 지났어요·D-day(D-0)·D-1은 말로, 그 밖은 D-n 그대로. */
export function deadlineStatus(
  dday: string | null,
): { label: string; kind: DeadlineStatusKind } | null {
  if (!dday) return null;
  if (dday === '지났어요') return { label: '지났어요', kind: 'od' };
  if (dday === 'D-day' || dday === 'D-0') return { label: '오늘', kind: 'today' };
  if (dday === 'D-1') return { label: '내일', kind: 'tomorrow' };
  return { label: dday, kind: 'plain' };
}

const MORE_RE = /^외 (\d+)건$/;

function deadlineListRow(item: DeadlineListItem, sectionKey: ChipKey | null): DeadlineListRow {
  const { date, time } = splitDueText(item.dueText);
  const status = deadlineStatus(item.dday);
  const range = date.includes('열림 ~');
  const tags = sectionKey === 'video' ? item.tags.filter((t) => t !== '출결 영상') : item.tags;
  const sub = [item.course, range ? date : null, ...tags].filter((v): v is string => Boolean(v));
  const day = status?.kind === 'today' && !range ? '오늘' : range ? '' : date;
  return {
    title: item.title,
    url: item.url,
    sub: sub.join(' · '),
    time: [day, time].filter(Boolean).join(' '),
    status,
  };
}

/** 카드 줄 구성. 마감일 기준(날짜 구역·구역 없음뿐)이면 한 목록으로 펴고, 과목별·종류별은 구역을 둔다. */
export function deadlineListView(
  parsed: ParsedDeadlineList,
  period: string | null = null,
): DeadlineListView {
  const flat = parsed.sections.every((s) => s.key === null || CHIPS[s.key].group === 'time');
  const groups = parsed.sections.map((s) => ({
    key: s.key,
    label: s.label,
    count: s.count,
    rows: s.items.map((it) => deadlineListRow(it, s.key)),
  }));
  const more = parsed.footer.reduce((n, line) => n + Number(MORE_RE.exec(line)?.[1] ?? 0), 0);
  const shown = groups.reduce((n, g) => n + g.rows.length, 0);
  const headerCount = shown + more;
  const named = period && !parsed.sections.some((x) => x.key === 'next') ? `${period} ` : '';
  return {
    flat,
    headerCount,
    headerText: `${named}마감 ${headerCount}건`,
    groups: flat
      ? [{ key: null, label: null, count: null, rows: groups.flatMap((g) => g.rows) }]
      : groups,
  };
}
