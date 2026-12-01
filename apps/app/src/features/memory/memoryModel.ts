import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import type { MemoryItem } from '../../data/types';

/** 지운 뒤 하단 바가 떠 있는 시간. 서버는 24시간 안이면 되돌린다(017). 값은 공용 되돌리기 띠 하나(D-258). */
export { UNDO_BAND_MS as UNDO_BAR_MS } from '../../components/display/partStyles';

export const MEMORY_INTRO = '대화에서 알게 된 것만 기억해요. 마음에 안 들면 지울 수 있어요.';
export const MEMORY_FOOTNOTE = '비밀번호나 민감한 내용은 기억하지 않아요.';
export const DELETE_NOTE = '지워도 대화 내용은 그대로 남아요.';

/** "11월 9일 대화". 날짜는 서울 기준. 앱에서 고친 것은 대화가 아니라 "앱에서 고침". */
export function memoryDate(m: Pick<MemoryItem, 'createdAt' | 'source'>): string {
  const [, mm, dd] = seoulYmd(new Date(m.createdAt)).split('-');
  const date = `${Number(mm)}월 ${Number(dd)}일`;
  return m.source === 'app_edit' ? `${date} · 앱에서 고침` : `${date} 대화`;
}

export interface MemoryRowView {
  key: string;
  seq: number;
  body: string;
  /** 학생이 한 말(따옴표 포함). 근거 인용이 없으면 null이고 지어내지 않는다 */
  quote: string | null;
  date: string;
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
      deleteLabel: `지우기: ${m.body}`,
    };
  });
}

/** 카드의 기억 번호 m<seq> 목록을 seq 숫자로. 모양이 다른 것은 버린다 */
export function parseMemoryRefs(refs: string[]): number[] {
  return refs.flatMap((r) => {
    const m = /^m([1-9][0-9]{0,5})$/.exec(r);
    return m ? [Number(m[1])] : [];
  });
}
