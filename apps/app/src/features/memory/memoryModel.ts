import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import type { MemoryItem, MemoryOrigin } from '../../data/types';

/** 지운 뒤 하단 바가 떠 있는 시간. 서버는 24시간 안이면 되돌린다(017). 값은 공용 되돌리기 띠 하나(D-258). */
export { UNDO_BAND_MS as UNDO_BAR_MS } from '../../components/display/partStyles';

export const MEMORY_INTRO =
  '일에 필요한 것(학번 선택·마감·시각)은 물어보지 않고 기억해 두고, 여기에서 지울 수 있어요. 건강·성적·가족 같은 이야기는 기억해 달라고 하실 때만 기억해요.';
export const MEMORY_FOOTNOTE = '비밀번호나 민감한 내용은 기억하지 않아요.';
export const DELETE_NOTE = '지워도 대화 내용은 그대로 남아요.';

/** "11월 9일 대화". 날짜는 서울 기준. 앱에서 고친 것은 대화가 아니라 "앱에서 고침". */
export function memoryDate(m: Pick<MemoryItem, 'createdAt' | 'source'>): string {
  const [, mm, dd] = seoulYmd(new Date(m.createdAt)).split('-');
  const date = `${Number(mm)}월 ${Number(dd)}일`;
  return m.source === 'app_edit' ? `${date} · 앱에서 고침` : `${date} 대화`;
}

export const ORIGIN_LABEL: Record<MemoryOrigin, string> = {
  student_said: '대화에서 말씀하신 것',
  card_pick: '카드에서 고르신 것',
  code_computed: 'Labre가 계산한 것',
  model_inferred: 'Labre가 짐작한 것',
  external: 'LMS에서 읽은 것',
};

/** origin이 없는 옛 응답은 서버 042와 같은 규칙: inferred만 짐작, 나머지는 말씀하신 것 */
export function memoryOrigin(m: Pick<MemoryItem, 'origin' | 'source'>): MemoryOrigin {
  return m.origin ?? (m.source === 'inferred' ? 'model_inferred' : 'student_said');
}

export const AUTO_GROUP_TITLE = '일에 쓰려고 자동으로 기억한 것';
export const ASKED_GROUP_TITLE = '기억해 달라고 하신 것';

/** 일에 쓰려고 묻지 않고 기억한 사실(fact 도구가 쓴 fact) */
const isAuto = (m: MemoryItem) => m.kind === 'fact' && m.createdBy === 'fact_tool';

export interface MemoryRowView {
  key: string;
  seq: number;
  body: string;
  /** 학생이 한 말(따옴표 포함). 근거 인용이 없으면 null이고 지어내지 않는다 */
  quote: string | null;
  date: string;
  /** 출처 한 줄: "대화에서 말씀하신 것 · 11월 9일 대화" */
  meta: string;
  deleteLabel: string;
}

/** 최근 것이 위. 같은 시각이면 큰 번호가 위 */
const newest = (a: MemoryItem, b: MemoryItem) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.seq - a.seq;

/** 기억 화면의 행. 묶음 머리도 설정 표시 행도 없다. */
export function memoryRows(items: MemoryItem[]): MemoryRowView[] {
  return [...items].sort(newest).map((m) => {
    const q = m.evidenceQuote?.trim();
    return {
      key: `m${m.seq}`,
      seq: m.seq,
      body: m.body,
      quote: q ? `\u201C${q}\u201D` : null,
      date: memoryDate(m),
      meta: `${ORIGIN_LABEL[memoryOrigin(m)]} · ${memoryDate(m)}`,
      deleteLabel: `지우기: ${m.body}`,
    };
  });
}

export interface MemoryGroupView {
  key: 'auto' | 'asked';
  title: string;
  rows: MemoryRowView[];
}

/** 일에 쓰려고 자동으로 기억한 것 / 기억해 달라고 하신 것. 빈 묶음은 내지 않는다 */
export function memoryGroups(items: MemoryItem[]): MemoryGroupView[] {
  return [
    { key: 'auto' as const, title: AUTO_GROUP_TITLE, rows: memoryRows(items.filter(isAuto)) },
    {
      key: 'asked' as const,
      title: ASKED_GROUP_TITLE,
      rows: memoryRows(items.filter((m) => !isAuto(m))),
    },
  ].filter((g) => g.rows.length > 0);
}

/** 카드의 기억 번호 m<seq> 목록을 seq 숫자로. 모양이 다른 것은 버린다 */
export function parseMemoryRefs(refs: string[]): number[] {
  return refs.flatMap((r) => {
    const m = /^m([1-9][0-9]{0,5})$/.exec(r);
    return m ? [Number(m[1])] : [];
  });
}
