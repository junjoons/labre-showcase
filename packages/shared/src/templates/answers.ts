// 대화 담당이 조회 도구로 바로 보여 주는 답(D-48). 날짜·제목·링크는 DB 값에서 넣는다(규칙 6). 모델 말풍선은 숫자·날짜를 못 쓴다.
import { dDay, formatDay, seoulYmd } from '../date/seoul';
import { isDeadlineLine } from '../schema/memory';
import { chipLine, type ChipKey } from './chips';
import { lmsLink } from './links';
import { courseLabel } from './lms';

const MAX_LINES = 10;

/** 마감 답에 보이는 최대 건수(D-54). item_update가 고르는 번호도 이 안이다 */
export const MAX_DEADLINES = 5;

export interface DeadlineRow {
  title: string;
  due_at: string;
  /** DB 과목명(학수번호 접두 포함 가능). 모르면 묶음 제목 없이 맨 뒤 */
  course?: string | null;
  /** 영상 길이(분). 영상 행만 보인다 */
  minutes?: number | null;
  /** 과제·토론 종류(D-73, user_items.item_type). 영상·모듈은 없음 */
  type?: 'assignment' | 'discussion' | null;
  /** 열리는 날(D-73, user_items.opens_at). 미래일 때만 "시작 ~ 마감" 꼴 */
  opens_at?: string | null;
  /** LMS 항목 주소(D-73, user_items.lms_url). LMS 모양이면 제목을 링크로(D-196, lmsLink로 다시 만든 것만) */
  url?: string | null;
  /** 시각 미정(D-219, user_items.due_time_unknown). due_at은 그날 23:59지만 날짜만 말한다 */
  due_time_unknown?: boolean | null;
}

const OFFSET_MS = 9 * 3600_000;
const pad = (n: number) => String(n).padStart(2, '0');
/** 서울 HH:MM */
function hm(at: Date): string {
  const s = new Date(at.getTime() + OFFSET_MS);
  return `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

const courseKey = (i: DeadlineRow) => (i.course ? courseLabel(i.course) : '');

/**
 * 화면 순서(D-55). 과목별로 묶고 과목은 가장 이른 마감 순(같으면 과목 이름 순), 과목 안은 마감 순이다. 과목을 모르는
 * 항목은 맨 뒤다. item_update의 번호는 이 순서에서 위부터 센 것이다
 */
export function orderDeadlines<T extends DeadlineRow>(items: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => a.due_at.localeCompare(b.due_at))) {
    const key = courseKey(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()]
    .sort(([ka, a], [kb, b]) => {
      if (!ka !== !kb) return ka ? -1 : 1;
      return (a[0] as T).due_at.localeCompare((b[0] as T).due_at) || ka.localeCompare(kb);
    })
    .flatMap(([, list]) => list);
}

/** 영상 길이(분). 과제·토론에는 보이지 않는다 */
const minutesOf = (i: DeadlineRow) => (!i.type && i.minutes && i.minutes > 0 ? i.minutes : null);
const titleOf = (i: DeadlineRow) => (i.type === 'discussion' ? `토론: ${i.title}` : i.title);
const TYPE_WORD = { assignment: '과제', discussion: '토론' } as const;

/** 마감 날짜와 시각. 시각 미정(D-219)이면 날짜만 */
function dueAt(i: DeadlineRow, now: Date): string {
  const due = new Date(i.due_at);
  const day = formatDay(seoulYmd(due), now, 'short');
  return i.due_time_unknown ? day : `${day} ${hm(due)}`;
}

/** 마감 일시. 열리는 날이 미래인 과제·토론은 "M/D(요일) 시작 ~ M/D(요일) HH:MM 마감" */
function dueText(i: DeadlineRow, now: Date): string {
  const at = dueAt(i, now);
  const opens = i.type && i.opens_at ? new Date(i.opens_at) : null;
  if (!opens || !(opens.getTime() > now.getTime())) return at;
  return `${formatDay(seoulYmd(opens), now, 'short')} 시작 ~ ${at} 마감`;
}

/** 마감까지 남은 날(서울 기준). 지났으면 지났어요 */
function relativeDue(due: Date, now: Date): string {
  if (due.getTime() < now.getTime()) return '지났어요';
  const days = dDay(seoulYmd(due), now);
  if (days <= 0) return '오늘';
  if (days === 1) return '내일';
  if (days === 2) return '모레';
  return `${days}일 뒤`;
}

/**
 * 학생 형식(D-57)의 한 항목. 자리표시자만 DB 값으로 채우고, 빈 값 때문에 남은 빈 괄호·겹친 구분자·양끝 구분자는 지운다.
 * 형식은 isDeadlineLine을 지난 것만 온다(고정 문구·숫자 없음)
 */
function formatLine(
  line: string,
  item: DeadlineRow,
  now: Date,
  esc: (text: string) => string = (text) => text,
): string {
  const due = new Date(item.due_at);
  const minutes = minutesOf(item);
  const values: Record<string, string> = {
    course: esc(courseKey(item)),
    // 형식에 {type}이 있으면 종류는 거기서 보이므로 제목에 "토론:"을 붙이지 않는다
    title: esc(line.includes('{type}') ? item.title : titleOf(item)),
    due: dueText(item, now),
    due_relative: relativeDue(due, now),
    video_length: minutes ? `영상 ${minutes}분` : '',
    type: item.type ? TYPE_WORD[item.type] : minutes ? '영상' : '',
  };
  return line
    .replace(/\{([a-z_]+)\}/g, (_m, key: string) => values[key] ?? '')
    .replace(/\[\s*\]|\(\s*\)/g, '')
    .replace(/(\s*([·|-])\s*)(?:[·|-]\s*)+/g, '$1')
    .replace(/^[\s·|-]+|[\s·|-]+$/g, '')
    .replace(/\s{2,}/g, ' ');
}

/**
 * 이미 정렬한 항목을 과목 칩 묶음으로(D-196, 루틴·브리핑 본문). 항목 줄은 목록과 같은 줄 함수(itemBlock)다. 학생 형식(line)이
 * 있으면 항목 줄을 그 형식으로 쓰고, 형식에 {course}가 있으면 묶음 머리를 빼고 빈 줄도 넣지 않는다
 */
function groupLines(items: DeadlineRow[], now: Date, line?: string | null): string[] {
  const custom = line && isDeadlineLine(line) ? line : null;
  if (custom?.includes('{course}')) return items.map((item) => formatLine(custom, item, now));
  const out: string[] = [];
  for (const group of runsBy(items, courseKey)) {
    const key = courseKey(group[0] as DeadlineRow);
    if (out.length > 0) out.push('');
    out.push(
      ...itemBlock(key ? { key: 'course', label: key } : null, group, now, {
        course: false,
        custom,
      }).lines,
    );
  }
  return out;
}

/**
 * 받아 둔 자료로 그린 마감 카드 끝 줄(D-135). 언제 받은 목록인지만 말하고 원인은 말하지 않는다: 새 조회가 늦어 뒤에서 이어 받는 중인지,
 * 바로 실패했는지는 뒤따르는 실제 이유 줄(느림 줄·LMS 문제 줄)이 말한다. 옛 꼬리("지금은 LMS를 못 열어서 N분 전 기준이에요.")는 늦음에도
 * 붙어 원인을 틀리게 말했다(X01 H1)
 */
export function staleTail(minutes: number): string {
  return `${Math.max(0, Math.floor(minutes))}분 전에 받아 둔 목록이에요.`;
}

/**
 * 기간 안의 마감 답(D-55, 학생이 준 형식). 첫 줄은 물은 기간의 답, 빈 줄 뒤 과목별 묶음. 최대 5건, 넘으면 "외 N건".
 * 비면 "없어요" 뒤 다음 마감을 같은 묶음으로 5건까지. 새 조회가 실패해 동기화 데이터로 답하면 받아 둔 때(staleTail)를 적는다.
 * 날짜·시각·제목·과목명·영상 길이는 모두 DB 필드에서 온다(규칙 6)
 */
export function deadlinesText(input: {
  label: string;
  items: DeadlineRow[];
  /** 기간 뒤의 마감들(마감 순) */
  next?: DeadlineRow[] | null;
  now: Date;
  /** 동기화 데이터로 답할 때 그 데이터가 몇 분 전 것인지 */
  staleMinutes?: number | null;
  /** 학생 형식의 한 줄(profiles.deadline_line, D-57). 없거나 허용되지 않으면 기본 형식 */
  line?: string | null;
  /** 마감 지난 미제출 과제·토론(D-73 결정 b). 밀린 과제를 물을 때만 넘기고, 넘기면 "지난 마감" 묶음이 붙는다 */
  overdue?: DeadlineRow[] | null;
}): string {
  const { label, items, next, now, staleMinutes, line, overdue } = input;
  const blocks: string[] = [];
  if (items.length === 0) {
    blocks.push(`${label} 마감은 없어요.`);
    const upcoming = orderDeadlines((next ?? []).slice(0, MAX_DEADLINES));
    if (upcoming.length > 0) blocks.push(groupLines(upcoming, now, line).join('\n'));
  } else {
    blocks.push(`${label} 마감 ${items.length}건이에요.`);
    blocks.push(groupLines(orderDeadlines(items).slice(0, MAX_DEADLINES), now, line).join('\n'));
    if (items.length > MAX_DEADLINES) blocks.push(`외 ${items.length - MAX_DEADLINES}건`);
  }
  if (overdue) {
    if (overdue.length === 0) blocks.push('지난 마감은 없어요.');
    else {
      blocks.push(`지난 마감 ${overdue.length}건이에요.`);
      blocks.push(
        groupLines(orderDeadlines(overdue).slice(0, MAX_DEADLINES), now, line).join('\n'),
      );
      if (overdue.length > MAX_DEADLINES) blocks.push(`외 ${overdue.length - MAX_DEADLINES}건`);
    }
  }
  if (staleMinutes !== null && staleMinutes !== undefined) blocks.push(staleTail(staleMinutes));
  return blocks.join('\n\n');
}

// ----- 피클식 목록(D-101, 설계 v2 3.6절) -----
// 모델은 한 줄 답만 쓰고 목록은 {{list}}가 이 함수들로 그린다. 첫 줄(deadlineFirstLine)은 목록 글에 넣지 않는다: 모델이 첫 줄을 쓰면
// 그 뒤에 목록 행이 오고, 모델이 안 쓰면 코드 첫 줄 + 목록이 나간다. 날짜·제목·과목·링크·영상 길이는 모두 DB 필드에서 온다(규칙 6)

/** 목록에 보이는 최대 건수(D-101). 지난 마감·오늘·내일 항목은 이 수와 상관없이 다 보이고 나머지가 남은 자리를 채운다 */
export const LIST_CAP = 10;
/** 기간 안이 비었을 때 보이는 다음 마감 건수 */
export const NEXT_PREVIEW = 3;

/** 마크다운 특수문자를 글자로. 화면이 마크다운을 그려도 LMS 글이 링크·강조를 만들지 못한다 */
export const escapeMarkdown = (text: string): string =>
  text.replace(/[\\`*_[\]()~#>!|<]/g, (c) => `\\${c}`);

/** LMS 글 한 줄로: 제어·폭 없는·양방향 제어 문자를 빼고 줄바꿈·빈칸을 한 칸으로(말풍선 모양을 바꾸지 못하게) */
export const oneLine = (text: string): string =>
  text
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export type DeadlineView = 'by_due' | 'by_course' | 'by_type';

/** 코드 첫 줄: 모델이 첫 줄을 쓰지 않았을 때 목록 앞에 붙는다("내일까지 마감 2건이에요.") */
export function deadlineFirstLine(label: string, count: number): string {
  return count === 0 ? `${label} 마감은 없어요.` : `${label} 마감 ${count}건이에요.`;
}

type ItemKind = 'assignment' | 'discussion' | 'video' | 'other';
/** 종류: 과제·토론은 user_items.item_type, 길이가 있는 영상은 출결 영상, 그 밖(퀴즈 등)은 그 밖의 마감 */
const kindOf = (i: DeadlineRow): ItemKind => i.type ?? (minutesOf(i) ? 'video' : 'other');
const KIND_ORDER: ItemKind[] = ['assignment', 'discussion', 'video', 'other'];
/** 같은 과목·출결 영상·같은 마감 시각이 이만큼 이상이면 한 줄로 묶는다 */
export const BUNDLE_MIN = 3;

/** 이어 있는 같은 키끼리 묶음(순서 그대로) */
function runsBy<T>(rows: readonly T[], key: (row: T) => string): T[][] {
  const out: T[][] = [];
  for (const row of rows) {
    const last = out.at(-1);
    if (last && key(last[0] as T) === key(row)) last.push(row);
    else out.push([row]);
  }
  return out;
}

/** 링크 제목: escapeMarkdown한 제목, LMS 모양 주소면 [제목](다시 만든 주소) */
function linkTitle(text: string, url: string | null | undefined): string {
  const title = escapeMarkdown(text);
  const link = lmsLink(url);
  return link ? `[${title}](${link})` : title;
}

/** 마감 꼬리 앞부분: 열리는 날이 미래면 "M/D(요일) 열림 ~ M/D(요일) HH:MM", 아니면 "~M/D(요일) HH:MM" */
function dueTail(i: DeadlineRow, now: Date) {
  const due = new Date(i.due_at);
  const at = dueAt(i, now);
  const opens = i.opens_at ? seoulYmd(new Date(i.opens_at)) : null;
  const today = seoulYmd(now);
  const past = due.getTime() < now.getTime();
  const days = dDay(seoulYmd(due), now);
  const future = opens !== null && opens > today;
  return {
    future,
    opensToday: opens === today,
    text: future ? `${formatDay(opens, now, 'short')} 열림 ~ ${at}` : `~${at}`,
    past,
    // 열리는 날이 미래면 "열림 ~ 마감"이 남은 때를 말한다(D-n 없음)
    dday: past || future ? null : days <= 0 ? 'D-day' : `D-${days}`,
  };
}

/**
 * 항목 줄 하나(D-196): "- 제목(링크) (꼬리)". 꼬리는 (과목 ·) ~마감 · D-n에 있는 것만 영상 N분 · 오늘 열림 · 지났어요 · 새로.
 * 열리는 날이 미래면 "(예정) " 앞머리와 "M/D(요일) 열림 ~ 마감"(D-n 없음). 학생 형식(custom)이 있으면 그 형식 그대로(글머리 없음)
 */
function itemLine(
  item: DeadlineRow,
  now: Date,
  opts: { course: boolean; custom: string | null; isNew?: boolean },
): string {
  if (opts.custom) return formatLine(opts.custom, item, now, escapeMarkdown);
  const d = dueTail(item, now);
  const parts: string[] = [];
  if (opts.course && item.course) parts.push(escapeMarkdown(courseKey(item)));
  parts.push(d.text);
  if (d.dday) parts.push(d.dday);
  const minutes = minutesOf(item);
  if (minutes) parts.push(`영상 ${minutes}분`);
  if (d.opensToday) parts.push('오늘 열림');
  if (d.past) parts.push('지났어요');
  if (opts.isNew) parts.push('새로');
  return `- ${d.future ? '(예정) ' : ''}${linkTitle(titleOf(item), item.url)} (${parts.join(' · ')})`;
}

/** 한 줄로 묶는 영상 키(같은 과목·같은 마감 시각). 영상이 아니면 null */
const bundleKey = (i: DeadlineRow) =>
  kindOf(i) === 'video' ? `${courseKey(i)}\u0000${i.due_at}` : null;

/**
 * 묶음 하나: 칩 머리(있으면, 개수 = 항목 수) + 항목 줄. 같은 과목·출결 영상·같은 마감 시각이 BUNDLE_MIN개 이상이면 첫 자리에 한 줄
 * "- <과목> 출결 영상 N개 (~마감 · D-n): [제목](주소) · …"(course가 false면 과목을 뺀다). 학생 형식이면 묶지 않는다.
 * order는 화면 순서(묶인 줄 안은 왼쪽부터)다
 */
function itemBlock<T extends DeadlineRow>(
  head: { key: ChipKey; label?: string } | null,
  rows: readonly T[],
  now: Date,
  opts: { course: boolean; custom: string | null; isNew?: (row: T) => boolean },
): { lines: string[]; order: T[] } {
  const lines: string[] = head
    ? [chipLine(head.key, { ...(head.label ? { label: head.label } : {}), count: rows.length })]
    : [];
  const order: T[] = [];
  const counts = new Map<string, number>();
  if (!opts.custom)
    for (const r of rows) {
      const k = bundleKey(r);
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  const done = new Set<string>();
  for (const row of rows) {
    const k = bundleKey(row);
    if (k && (counts.get(k) ?? 0) >= BUNDLE_MIN) {
      if (done.has(k)) continue;
      done.add(k);
      const group = rows.filter((r) => bundleKey(r) === k);
      const d = dueTail(row, now);
      const name = opts.course && row.course ? `${escapeMarkdown(courseKey(row))} ` : '';
      const tail = [d.text, d.past ? '지났어요' : d.dday].filter(Boolean).join(' · ');
      const links = group.map((r) => linkTitle(r.title, r.url)).join(' · ');
      lines.push(`- ${name}출결 영상 ${group.length}개 (${tail}): ${links}`);
      order.push(...group);
      continue;
    }
    lines.push(
      itemLine(row, now, {
        course: opts.course,
        custom: opts.custom,
        isNew: opts.isNew?.(row) === true,
      }),
    );
    order.push(row);
  }
  return { lines, order };
}

/** 같은 목록 비교(D-61)용: '새로' 꼬리를 뗀 글. 이스케이프된 제목 안의 '\)'는 건드리지 않는다 */
export const withoutNewTag = (text: string): string => text.replace(/ · 새로\)/g, ')');

/** 실제로 0건인 수강 과목 각주: "도시문화는 이번 주 남은 게 없어요." */
function emptyCoursesNote(names: string[], label: string): string {
  const joined = names.map((n) => escapeMarkdown(courseLabel(n))).join(', ');
  const word = /[가-힣]$/.test(joined) ? joined : `${joined} 과목`;
  return `${word}${topic(word)} ${label} 남은 게 없어요.`;
}

/**
 * 마감 목록 글(첫 줄 없음, D-196 모양). 묶음 머리는 칩 줄: by_due는 지난 마감·오늘·내일·그 뒤(·다음 마감) time 칩, by_course는
 * 과목 칩, by_type은 과제·토론·출결 영상·그 밖의 마감 kind 칩. 항목은 "- 제목(링크) (꼬리)"이고 by_due·by_type 꼬리는 과목부터.
 * 상한은 LIST_CAP건이되 지난 마감·오늘·내일 항목은 다 보이고(그만큼 나머지 자리가 줄어든다) 넘친 수는 "외 N건"이다. all이면 전부.
 * 기간 안이 비면 다음 마감 NEXT_PREVIEW건. 보인 항목은 화면 순서(위부터, 묶인 줄 안은 왼쪽부터)로 shown에 돌려준다(item_update
 * 번호의 기준). isNew는 직전에 보인 같은 목록과 견주어 새로 생긴 항목이다(견줄 목록이 없으면 넘기지 않는다)
 */
export function deadlineListText<T extends DeadlineRow>(input: {
  view: DeadlineView;
  /** 기간 안의 마감(마감 지난 미제출 제외) */
  items: T[];
  /** 기간 뒤의 마감들(마감 순) */
  next?: T[] | null;
  /** 마감 지난 미제출 과제·토론. 넘기면 "지난 마감" 묶음이 붙는다(빈 배열이면 "지난 마감은 없어요.") */
  overdue?: T[] | null;
  now: Date;
  /** 학생 형식의 한 줄(profiles.deadline_line, D-57) */
  line?: string | null;
  /** 상한 없이 전부 */
  all?: boolean;
  /** 기간 안에 실제로 0건인 수강 과목(DB 과목명). by_course·by_type 각주 */
  emptyCourses?: string[];
  /** 기간 말(각주 문장에 쓴다) */
  label?: string;
  /** 동기화 데이터로 답할 때 그 데이터가 몇 분 전 것인지 */
  staleMinutes?: number | null;
  /** 직전에 보인 같은 목록에 없던 항목인지(꼬리 '새로') */
  isNew?: (row: T) => boolean;
}): { text: string; shown: T[]; hidden: number } {
  const { view, items, next, overdue, now, line, all, emptyCourses, label, staleMinutes, isNew } =
    input;
  const custom = line && isDeadlineLine(line) ? line : null;
  const flat = !!custom?.includes('{course}');
  const dayOf = (i: T) => dDay(seoulYmd(new Date(i.due_at)), now);
  const byTime = (a: T, b: T) => a.due_at.localeCompare(b.due_at);
  const blocks: string[] = [];
  const shown: T[] = [];
  const block = (head: { key: ChipKey; label?: string } | null, rows: T[], course: boolean) => {
    const out = itemBlock(flat ? null : head, rows, now, {
      course: course && !custom,
      custom,
      ...(isNew ? { isNew } : {}),
    });
    blocks.push(out.lines.join('\n'));
    shown.push(...out.order);
  };
  const sorted = [...items].sort(byTime);
  const late = overdue ? [...overdue].sort(byTime) : [];
  const urgent = sorted.filter((i) => dayOf(i) <= 1);
  const rest = sorted.filter((i) => dayOf(i) > 1);
  const budget = all ? Infinity : Math.max(0, LIST_CAP - urgent.length - late.length);
  const kept = rest.slice(0, budget);
  const hidden = rest.length - kept.length;
  const overdueBlock = () => {
    if (!overdue) return;
    if (late.length === 0) blocks.push('지난 마감은 없어요.');
    else block({ key: 'overdue' }, late, true);
  };

  if (sorted.length === 0) {
    if (view === 'by_due') overdueBlock();
    const upcoming = [...(next ?? [])].sort(byTime).slice(0, all ? Infinity : NEXT_PREVIEW);
    if (upcoming.length > 0) block({ key: 'next' }, upcoming, true);
    if (view !== 'by_due') overdueBlock();
  } else if (view === 'by_due') {
    overdueBlock();
    const today = urgent.filter((i) => dayOf(i) <= 0);
    const tomorrow = urgent.filter((i) => dayOf(i) === 1);
    // 오늘·내일·지난 마감 없이 "그 뒤"뿐이면 머리 없이 보인다(먼 날짜 하나를 물은 답에 "그 뒤"는 어색하다)
    if (today.length === 0 && tomorrow.length === 0 && blocks.length === 0 && kept.length > 0)
      block(null, kept, true);
    else
      for (const [key, rows] of [
        ['today', today],
        ['tomorrow', tomorrow],
        ['later', kept],
      ] as const) {
        if (rows.length > 0) block({ key }, [...rows], true);
      }
    if (hidden > 0) blocks.push(`외 ${hidden}건`);
  } else if (view === 'by_type') {
    const pool = [...urgent, ...kept].sort(byTime);
    if (flat) block(null, pool, false);
    else
      for (const kind of KIND_ORDER) {
        const rows = pool.filter((r) => kindOf(r) === kind);
        if (rows.length > 0) block({ key: kind }, rows, true);
      }
    if (hidden > 0) blocks.push(`외 ${hidden}건`);
    overdueBlock();
  } else {
    const ordered = orderDeadlines([...urgent, ...kept]);
    if (flat) block(null, ordered, false);
    else
      for (const group of runsBy(ordered, courseKey)) {
        const key = courseKey(group[0] as T);
        block(key ? { key: 'course', label: key } : null, group, false);
      }
    if (hidden > 0) blocks.push(`외 ${hidden}건`);
    overdueBlock();
  }
  if (view !== 'by_due' && emptyCourses && emptyCourses.length > 0 && label)
    blocks.push(emptyCoursesNote(emptyCourses, label));
  if (staleMinutes !== null && staleMinutes !== undefined) blocks.push(staleTail(staleMinutes));
  return { text: blocks.join('\n\n'), shown, hidden };
}

/** 공지 검색 결과 */
export function noticesText(hits: { title: string; url: string | null }[]): string {
  if (hits.length === 0) return '맞는 공지를 찾지 못했어요.';
  return [
    '찾은 공지예요.',
    ...hits.slice(0, MAX_LINES).map((h) => `- ${h.title}${h.url ? ` ${h.url}` : ''}`),
  ].join('\n');
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 받침이 있으면 은, 없으면 는 */
function topic(word: string): string {
  const code = (word.at(-1) as string).charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 > 0 ? '은' : '는';
}

// ----- 사실 자리 값(D-99, 설계 v2 3.2절) -----
// 대화 모델이 쓴 {{due:d7k2}} 같은 자리를 채우는 값이다. 모두 명사구이고 조사는 넣지 않는다. 서울 시각, 한 턴의 now 하나로
// 계산한다(규칙 6). "이번 주 금요일"·"자정"은 값으로 만들지 않는다(국립국어원 권고).

const DAY_MS = 86400_000;
function seoulParts(at: Date) {
  const s = new Date(at.getTime() + OFFSET_MS);
  return {
    m: s.getUTCMonth() + 1,
    d: s.getUTCDate(),
    dow: s.getUTCDay(),
    h: s.getUTCHours(),
    mi: s.getUTCMinutes(),
  };
}

/** 마감 때: 오늘 HH:MM · 내일 HH:MM · 그 뒤(와 지난 날)는 M/D(요일) HH:MM. 시각 미정(D-219)이면 날짜만 */
export function slotDueText(at: Date, now: Date, opts: { timeUnknown?: boolean } = {}): string {
  const p = seoulParts(at);
  const days = dDay(seoulYmd(at), now);
  const day = days === 0 ? '오늘' : days === 1 ? '내일' : `${p.m}/${p.d}(${WEEK[p.dow]})`;
  return opts.timeUnknown ? day : `${day} ${pad(p.h)}:${pad(p.mi)}`;
}

/** 남은 때: 1시간 안은 N분, 하루 안은 N시간, 그 뒤는 N일(모두 내림, 최소 1분). 지났으면 null */
export function slotLeftText(at: Date, now: Date): string | null {
  const diff = at.getTime() - now.getTime();
  if (diff <= 0) return null;
  if (diff < 3600_000) return `${Math.max(1, Math.floor(diff / 60_000))}분`;
  if (diff < DAY_MS) return `${Math.floor(diff / 3600_000)}시간`;
  return `${Math.floor(diff / DAY_MS)}일`;
}

/** 그날: M월 D일(요일) */
export function slotDayText(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${WEEK[d.getUTCDay()]})`;
}

/** 벽시계: 오전·오후 N시, 분이 있으면 N시 M분. 0시는 오전 12시, 12시는 오후 12시 */
export function slotClockText(h: number, mi: number): string {
  const half = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${half} ${h12}시${mi ? ` ${mi}분` : ''}`;
}

/** 한 번 울릴 때: M/D(요일) 오전·오후 N시 */
export function slotOnceText(at: Date): string {
  const p = seoulParts(at);
  return `${p.m}/${p.d}(${WEEK[p.dow]}) ${slotClockText(p.h, p.mi)}`;
}

/** 길이(분): N분 */
export const slotMinutesText = (minutes: number): string => `${minutes}분`;

/** 자리 줄임 상한(코드 포인트) */
export const SLOT_TEXT_MAX = 24;

/** 제목·과목 줄임: 24자 넘으면 첫 ':'·'(' 앞(2~24자일 때)이나 앞 20자+… */
export function slotShortText(text: string): string {
  const t = text.trim();
  const chars = [...t];
  if (chars.length <= SLOT_TEXT_MAX) return t;
  const cut = chars.findIndex((c) => c === ':' || c === '(');
  if (cut >= 2) {
    const head = chars.slice(0, cut).join('').trim();
    if ([...head].length >= 2 && [...head].length <= SLOT_TEXT_MAX) return head;
  }
  return `${chars.slice(0, 20).join('').trim()}…`;
}

/**
 * 학생 턴이 보인 말 없이 끝나려 할 때의 한 줄(D-149). 학생에게 다시 보내 달라고 하지 않고, 몇 초 뒤 대화 담당이 같은 요청으로 실제로 다시
 * 시도한다(자동 재시도). 끝 부호 규칙(D-136)을 지킨다
 */
export const TURN_RETRY_NOTICE_LINE = '잠깐만요, 다시 정리해서 말씀드릴게요.';
/**
 * 이전 버전이 낸 다시 시도 알림 줄(D-275 전: '보내다가 막혔어요'는 내부 사정이라 바꿨다). 새로 보내지 않고, 재시작 뒤 재시도 찾기와 끊김 판단이
 * 이미 나간 옛 행을 계속 알아보도록 둔다
 */
export const PAST_TURN_RETRY_NOTICE_LINES: readonly string[] = [
  '죄송해요, 보내다가 막혔어요. 바로 다시 정리해서 보낼게요.',
];
/** 지금과 이전의 다시 시도 알림 줄 전부 */
export const TURN_RETRY_NOTICE_LINES: readonly string[] = [
  TURN_RETRY_NOTICE_LINE,
  ...PAST_TURN_RETRY_NOTICE_LINES,
];
/**
 * 자동 재시도(D-149)도 끝내 답을 못 냈을 때의 마지막 한 줄. 무엇을 못 했는지만 말한다(다시 보내 달라는 말, 돌아오는 길이 없는 약속 없음)
 */
export const TURN_GAVE_UP_LINE = '다시 정리해 봤지만 확인된 내용만으로는 이 답을 못 만들었어요.';
/** 직전 턴도 TURN_GAVE_UP_LINE으로 끝났을 때(D-149). 같은 줄을 연달아 두 번 보내지 않는다 */
export const TURN_GAVE_UP_AGAIN_LINE = '이번에도 확인된 내용만으로는 답을 못 만들었어요.';
/**
 * D-137의 끊김 줄(학생에게 다시 보내 달라고 했다). D-149부터 새로 보내지 않고, 저장된 옛 행에서 직전 턴이 끊겼는지 알아볼 때만 쓴다
 */
export const TURN_STUCK_LINE =
  '죄송해요, 답을 정리하다 막혔어요. 같은 질문을 한 번만 더 보내 주시면 바로 이어서 답해 드려요.';
/** D-137의 연달아 끊김 줄. 옛 행 판단용(D-149) */
export const TURN_STUCK_AGAIN_LINE =
  '또 막혀서 죄송해요. 질문을 짧게 나눠 하나씩 보내 주시면 하나씩 바로 답해 드려요.';
/** D-137 전의 끊김 줄. 저장된 옛 행에서 직전 턴이 끊겼는지 알아볼 때만 쓴다(학생에게 새로 보내지 않는다) */
export const LEGACY_TURN_FALLBACK_LINE = '죄송해요, 방금 제 답이 끊겼어요.';
/** 끊김 줄 전부(D-149 새 줄 셋 + 옛 줄 셋 + D-275 전 알림 줄). 직전 턴 판단과 채점(S11)이 쓴다 */
export const TURN_STUCK_LINES: readonly string[] = [
  TURN_RETRY_NOTICE_LINE,
  TURN_GAVE_UP_LINE,
  TURN_GAVE_UP_AGAIN_LINE,
  TURN_STUCK_LINE,
  TURN_STUCK_AGAIN_LINE,
  LEGACY_TURN_FALLBACK_LINE,
  ...PAST_TURN_RETRY_NOTICE_LINES,
];

/**
 * 보인 줄들이 끊김으로 끝났는지(D-149). 마지막 끊김 줄이 다시 시도 알림(TURN_RETRY_NOTICE_LINE)이고 그 뒤에 끊김 줄이 아닌 줄(같은 요청의
 * 실제 답)이 이어 나갔으면 끊긴 것이 아니다. 끊김 줄이 없으면 false. 우리가 낸 고정 줄과 글자가 같은지만 본다
 */
export function endsStuck(bodies: readonly string[]): boolean {
  const stuck = new Set(TURN_STUCK_LINES);
  const texts = bodies.map((b) => b.trim());
  let last = -1;
  texts.forEach((b, i) => {
    if (stuck.has(b)) last = i;
  });
  if (last < 0) return false;
  if (!TURN_RETRY_NOTICE_LINES.includes(texts[last]!)) return true;
  return !texts.slice(last + 1).some((b) => b !== '' && !stuck.has(b));
}

/**
 * 핵심 숫자 사실 줄의 출처 종류 이름(D-155). LMS 읽기 종류(lms_read kind)와 대화 창의 카드 종류. 모르는 종류는 LMS 자료
 */
export const NUMBER_SOURCE_LABELS: Readonly<Record<string, string>> = {
  grade: '성적 항목',
  submission_comment: '제출물 코멘트',
  notice: '공지',
  assignment: '과제 설명',
  syllabus: '강의계획서',
  page: '강의 페이지',
  file_list: '파일 목록',
  discussion: '게시판',
  message: 'LMS 메시지',
  quiz: '퀴즈',
  task_result: '맡긴 일 결과',
  deadlines: '마감 목록',
  attendance: '출결',
  notices: '공지',
  lms: 'LMS 자료',
};

/**
 * 핵심 숫자 사실 줄(D-155). 날짜 관문 등으로 문장이 빠졌는데 그 문장에 출처 있는 점수가 있었을 때, 남은 말 끝에 붙이는 한 줄이다.
 * 출처 종류 이름 + 자료에 적힌 숫자 그대로. 끝 부호 규칙(D-136)을 지킨다
 */
export function numberFactLine(label: string, numbers: readonly string[]): string {
  return `${label}: ${numbers.join(', ')}.`;
}
