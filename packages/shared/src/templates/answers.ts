// 대화 담당이 조회 도구로 바로 보여 주는 답(D-48). 날짜·제목·링크는 DB 값에서 넣는다(규칙 6). 모델 말풍선은 숫자·날짜를 못 쓴다.
import { dDay, formatDay, seoulYmd } from '../date/seoul';
import type { ResolvedDay } from '../date/relative';
import { isDeadlineLine } from '../schema/memory';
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
  /** LMS 항목 주소(D-73, user_items.lms_url). 과제·토론 줄에만 붙인다 */
  url?: string | null;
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

/** 마감 일시. 열리는 날이 미래인 과제·토론은 "M/D(요일) 시작 ~ M/D(요일) HH:MM 마감" */
function dueText(i: DeadlineRow, now: Date): string {
  const due = new Date(i.due_at);
  const at = `${formatDay(seoulYmd(due), now, 'short')} ${hm(due)}`;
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
function formatLine(line: string, item: DeadlineRow, now: Date): string {
  const due = new Date(item.due_at);
  const minutes = minutesOf(item);
  const values: Record<string, string> = {
    course: courseKey(item),
    // 형식에 {type}이 있으면 종류는 거기서 보이므로 제목에 "토론:"을 붙이지 않는다
    title: line.includes('{type}') ? item.title : titleOf(item),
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
 * 이미 정렬한 항목을 "[과목]" 묶음 줄로. 항목 줄은 "제목 · M/D(요일) HH:MM · 영상 N분 · 지났어요". 학생 형식(line)이
 * 있으면 항목 줄을 그 형식으로 쓰고, 형식에 {course}가 있으면 묶음 머리를 빼고 빈 줄도 넣지 않는다
 */
function groupLines(items: DeadlineRow[], now: Date, line?: string | null): string[] {
  const custom = line && isDeadlineLine(line) ? line : null;
  if (custom?.includes('{course}')) return items.map((item) => formatLine(custom, item, now));
  const out: string[] = [];
  let current: string | null = null;
  for (const item of items) {
    const key = courseKey(item);
    if (key !== current) {
      if (current !== null) out.push('');
      if (key) out.push(`[${key}]`);
      current = key;
    }
    if (custom) {
      out.push(formatLine(custom, item, now));
      continue;
    }
    const due = new Date(item.due_at);
    const parts = [titleOf(item), dueText(item, now)];
    const minutes = minutesOf(item);
    if (minutes) parts.push(`영상 ${minutes}분`);
    if (due.getTime() < now.getTime()) parts.push('지났어요');
    if (item.type && item.url) parts.push(item.url);
    out.push(parts.join(' · '));
  }
  return out;
}

/**
 * 기간 안의 마감 답(D-55, 학생이 준 형식). 첫 줄은 물은 기간의 답, 빈 줄 뒤 과목별 묶음. 최대 5건, 넘으면 "외 N건".
 * 비면 "없어요" 뒤 다음 마감을 같은 묶음으로 5건까지. 새 조회가 실패해 동기화 데이터로 답하면 "N분 전 기준"을 적는다.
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
  if (staleMinutes !== null && staleMinutes !== undefined) {
    blocks.push(`지금은 LMS를 못 열어서 ${Math.max(0, Math.floor(staleMinutes))}분 전 기준이에요.`);
  }
  return blocks.join('\n\n');
}

/** 아직 없는 기능(캘린더 등록, 아침 알림 등) 부탁에 하는 한 마디(D-55) */
export function unsupportedText(): string {
  return '그건 아직 못 해요.';
}

/** 공지 검색 결과 */
export function noticesText(hits: { title: string; url: string | null }[]): string {
  if (hits.length === 0) return '맞는 공지를 찾지 못했어요';
  return [
    '찾은 공지예요',
    ...hits.slice(0, MAX_LINES).map((h) => `- ${h.title}${h.url ? ` ${h.url}` : ''}`),
  ].join('\n');
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 받침이 있으면 은, 없으면 는 */
function topic(word: string): string {
  const code = (word.at(-1) as string).charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 > 0 ? '은' : '는';
}

/**
 * 날짜 카드(D-50). 날짜·요일은 resolveDay가 서울 기준으로 계산한 값에서만 쓴다(규칙 6). 요일이 든 말(다음 주
 * 화요일)은 요일을 되풀이하지 않고, 오늘·내일 같은 말에는 요일을 붙인다
 */
export function dateText(day: ResolvedDay): string {
  const d = new Date(`${day.ymd}T00:00:00Z`);
  const date = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
  const weekday = /요일$/.test(day.label) ? '' : ` ${WEEK[d.getUTCDay()]}요일`;
  return `${day.label}${topic(day.label)} ${date}${weekday}이에요`;
}
