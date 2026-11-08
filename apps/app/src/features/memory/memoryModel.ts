import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import type { MemoryItem, MemorySettings } from '../../data/types';

/** 지운 뒤 하단 바가 떠 있는 시간. 서버는 24시간 안이면 되돌린다(017). */
export const UNDO_BAR_MS = 6000;

export const MEMORY_NOTE = '부탁하신 것만 기억해요. 비밀번호나 민감한 내용은 기억하지 않아요.';
export const DELETE_NOTE = '지워도 대화 내용은 그대로 남아요.';

const SOURCE_LABEL: Record<string, string> = {
  explicit: '직접 말함',
  correction: '고쳐 말함',
};

/** "11월 9일 대화 · 직접 말함". 날짜는 서울 기준. 앱에서 고친 것은 대화가 아니라 "앱에서 고침". */
export function memoryMeta(m: Pick<MemoryItem, 'createdAt' | 'source'>): string {
  const [, mm, dd] = seoulYmd(new Date(m.createdAt)).split('-');
  const date = `${Number(mm)}월 ${Number(dd)}일`;
  if (m.source === 'app_edit') return `${date} · 앱에서 고침`;
  const label = SOURCE_LABEL[m.source];
  return label ? `${date} 대화 · ${label}` : `${date} 대화`;
}

const PLACEHOLDER_NAME: Record<string, string> = {
  course: '과목',
  title: '제목',
  due: '마감',
  due_relative: '남은 때',
  video_length: '영상 길이',
  type: '유형',
};

/** 마감 한 줄 형식의 {자리표시자}를 한글 이름으로 */
export function deadlineLineText(line: string): string {
  return line.replace(/\{(\w+)\}/g, (all, k: string) => PLACEHOLDER_NAME[k] ?? all);
}

export interface MemoryRowView {
  key: string;
  /** 서버 기억의 번호. 설정 표시 행은 null이라 지울 수 없다 */
  seq: number | null;
  body: string;
  meta: string;
}

export interface MemoryGroup {
  key: string;
  title: string;
  rows: MemoryRowView[];
}

const ORDER = [
  ['rule', '응답 규칙'],
  ['dislike', '싫어하는 것'],
  ['like', '좋아하는 것'],
  ['course', '과목'],
  ['fact', '일정·사실'],
] as const;

function groupKey(m: MemoryItem): (typeof ORDER)[number][0] {
  if (m.scope.startsWith('course:')) return 'course';
  if (m.kind === 'rule') return 'rule';
  if (m.kind === 'dislike') return 'dislike';
  if (m.kind === 'like') return 'like';
  return 'fact';
}

/** 최근 것이 위. 같은 시각이면 큰 번호가 위 */
const newest = (a: MemoryItem, b: MemoryItem) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.seq - a.seq;

/**
 * 기억 화면의 묶음. 빈 묶음은 없다. 설정은 마감 한 줄 형식이 있을 때와 말투가 반말일 때만 보인다
 * (기본값은 학생이 부탁한 것이 아니다).
 */
export function groupMemories(items: MemoryItem[], settings: MemorySettings): MemoryGroup[] {
  const groups: MemoryGroup[] = [];
  for (const [key, title] of ORDER) {
    const rows = items
      .filter((m) => groupKey(m) === key)
      .sort(newest)
      .map((m) => ({ key: `m${m.seq}`, seq: m.seq, body: m.body, meta: memoryMeta(m) }));
    if (rows.length) groups.push({ key, title, rows });
  }
  const setting: MemoryRowView[] = [];
  if (settings.deadlineLine)
    setting.push({
      key: 'setting-deadline',
      seq: null,
      body: `마감 한 줄 형식 · ${deadlineLineText(settings.deadlineLine)}`,
      meta: '설정',
    });
  if (settings.replyTone === 'banmal')
    setting.push({ key: 'setting-tone', seq: null, body: '답 말투 · 반말', meta: '설정' });
  if (setting.length) groups.push({ key: 'setting', title: '설정', rows: setting });
  return groups;
}

/** 카드의 기억 번호 m<seq> 목록을 seq 숫자로. 모양이 다른 것은 버린다 */
export function parseMemoryRefs(refs: string[]): number[] {
  return refs.flatMap((r) => {
    const m = /^m([1-9][0-9]{0,5})$/.exec(r);
    return m ? [Number(m[1])] : [];
  });
}
