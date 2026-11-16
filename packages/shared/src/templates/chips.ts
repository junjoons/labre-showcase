// 답변 말풍선 안 구분 칩 표기(D-194). 서버 글은 '### <표시> <이름>[ · N개]' 줄을 쓰고 앱은 그 줄을 칩으로 그린다.
// 옛 앱은 같은 줄을 굵은 제목 '📝 과제 · 3개'로 그린다(앱 버전을 몰라도 깨져 보이지 않는 표기).
// 서버 마감 카드도 이 파일만 쓴다.
import { escapeMarkdown, oneLine } from './answers';

export type ChipGroup = 'kind' | 'time' | 'course';
export type ChipKey =
  | 'assignment'
  | 'discussion'
  | 'video'
  | 'other'
  | 'notice'
  | 'attendance'
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'later'
  | 'next'
  | 'course';

/** 표시 이모지는 FE0F 없이 그 자체로 이모지인 것만. 과목 칩은 이름이 과목 이름이다. */
export const CHIPS: Record<ChipKey, { mark: string; name: string | null; group: ChipGroup }> = {
  assignment: { mark: '📝', name: '과제', group: 'kind' },
  discussion: { mark: '💬', name: '토론', group: 'kind' },
  video: { mark: '🎬', name: '출결 영상', group: 'kind' },
  other: { mark: '📌', name: '그 밖의 마감', group: 'kind' },
  notice: { mark: '📢', name: '공지', group: 'kind' },
  attendance: { mark: '🙋', name: '출결', group: 'kind' },
  overdue: { mark: '⏰', name: '지난 마감', group: 'time' },
  today: { mark: '📅', name: '오늘', group: 'time' },
  tomorrow: { mark: '📅', name: '내일', group: 'time' },
  later: { mark: '📅', name: '그 뒤', group: 'time' },
  next: { mark: '📅', name: '다음 마감', group: 'time' },
  course: { mark: '📘', name: null, group: 'course' },
};

export type ChipLineParts = { key: ChipKey; label: string; count: number | null };

const MAX_COURSE_CHARS = 40;
const KEYS = Object.keys(CHIPS) as ChipKey[];
const unescape = (s: string) => s.replace(/\\([!-/:-@[-`{-~])/g, '$1');

export function chipLine(key: ChipKey, opts: { label?: string; count?: number } = {}): string {
  const chip = CHIPS[key];
  let name = chip.name;
  if (name === null) {
    const label = oneLine(opts.label ?? '');
    if (!label) throw new Error('과목 칩에는 과목 이름이 있어야 한다');
    name = escapeMarkdown(label);
  }
  return `### ${chip.mark} ${name}${opts.count ? ` · ${opts.count}개` : ''}`;
}

const CHIP_LINE = /^###[ \t]+(\S+)[ \t]+(.+?)(?:[ \t]+·[ \t]+(\d+)개)?[ \t]*$/u;

/** 칩 줄이면 {key, label, count}, 아니면 null(그때는 보통 제목으로 그린다). */
export function parseChipLine(line: string): ChipLineParts | null {
  const m = CHIP_LINE.exec(line.trim());
  if (!m) return null;
  const [, mark, rawName, digits] = m as unknown as [string, string, string, string | undefined];
  let count: number | null = null;
  if (digits !== undefined) {
    count = Number(digits);
    if (count === 0 || digits.length >= 4) return null;
  }
  const fixed = KEYS.find((k) => CHIPS[k].mark === mark && CHIPS[k].name === rawName);
  if (fixed) return { key: fixed, label: rawName, count };
  if (mark !== CHIPS.course.mark) return null;
  const label = unescape(rawName).trim();
  if (!label || [...label].length > MAX_COURSE_CHARS) return null;
  return { key: 'course', label, count };
}

const TIME_HEADS: Record<string, ChipKey> = {
  오늘: 'today',
  내일: 'tomorrow',
  '그 뒤': 'later',
  '지난 마감': 'overdue',
  '다음 마감': 'next',
};
const LEGACY_HEAD = /^\[((?:\\.|[^\\[\]])+)\]$/;

/** 지금 서버 마감 글의 혼자 있는 '[이름]' 줄. 때 이름이면 time, 그 밖은 과목. 링크와 '\[' 는 머리가 아니다. */
export function parseLegacyHead(line: string): ChipLineParts | null {
  const m = LEGACY_HEAD.exec(line.trim());
  if (!m) return null;
  const label = unescape(m[1]!).trim();
  if (!label || [...label].length > MAX_COURSE_CHARS) return null;
  const time = TIME_HEADS[label];
  return time ? { key: time, label, count: null } : { key: 'course', label, count: null };
}
