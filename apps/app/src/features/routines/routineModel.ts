import {
  describeRoutine,
  shortWhen,
  SYSTEM_ROUTINES,
} from '../../../../../packages/shared/src/templates/routine';
import type { RoutineItem, RoutineSet } from '../../data/types';

export { UNDO_BAR_MS } from '../memory/memoryModel';

/** 활성 루틴 상한(018 routine_set_status_core와 같다) */
export const ROUTINE_LIMIT = 10;

/** 묶음 머리. 활성 개수 n/10 */
export const mineLabel = (active: number): string => `내가 만든 루틴 ${active}/${ROUTINE_LIMIT}`;

export const EMPTY_ROW = '아직 만든 루틴이 없어요';
export const DEFAULT_TAG = '끌 수 없음';
export const EMPTY_HINT = '대화에서 "마감 당일 아침에 알려줘"처럼 말하면 만들어져요.';
export const ROUTINE_FAILED = '바꾸지 못했어요. 다시 시도해 주세요.';
export const ROUTINE_DELETE_FAILED = '지우지 못했어요. 다시 시도해 주세요.';
export const ROUTINE_RESTORE_FAILED = '되돌리지 못했어요. 목록을 다시 불러왔어요.';
export const DEFAULT_NOTE =
  '기본 알림은 끄거나 바꿀 수 없어요. 주 5건을 넘기지 않고, 같은 날 마감은 한 번에 묶어 보내요.';

/** 기본 알림 행. 이름은 화면용, 설명은 서버 템플릿(SYSTEM_ROUTINES)과 같은 문자열 */
export const DEFAULT_ROWS = [
  { key: 'system:d1', title: '마감 전날 저녁 묶음', description: SYSTEM_ROUTINES[0].description },
  {
    key: 'system:weekly',
    title: '월요일 주간 브리핑',
    description: SYSTEM_ROUTINES[1].description,
  },
] as const;

export interface RoutineRowView {
  key: string;
  seq: number;
  title: string;
  description: string;
  next: string;
  on: boolean;
}

/** 행 아래 한 줄. 날짜·시각은 서울 템플릿 */
export function nextText(r: RoutineItem): string {
  if (r.status === 'paused') return '꺼져 있어요';
  if (r.nextRunAt) return `다음 ${shortWhen(new Date(r.nextRunAt))}`;
  return r.trigger_type === 'event' ? '지금은 해당하는 마감이 없어요' : '다음 실행이 없어요';
}

/** 새 번호가 위 */
export function routineRows(items: RoutineItem[]): RoutineRowView[] {
  return [...items]
    .sort((a, b) => b.seq - a.seq)
    .map((r) => ({
      key: `r${r.seq}`,
      seq: r.seq,
      title: r.title,
      description: describeRoutine(r),
      next: nextText(r),
      on: r.status === 'active',
    }));
}

export const activeCount = (items: RoutineItem[]): number =>
  items.filter((r) => r.status === 'active').length;

/** 낙관적 반영. 지우면 목록에서 빠진다. 원본은 바꾸지 않는다 */
export function withStatus(items: RoutineItem[], seq: number, to: RoutineSet): RoutineItem[] {
  if (to === 'cancelled') return items.filter((r) => r.seq !== seq);
  return items.map((r) => (r.seq === seq ? { ...r, status: to } : r));
}

/** 카드의 다음 실행. 최대 3개, 없으면 null */
export function nextRunsLine(isos: string[]): string | null {
  const when = isos.slice(0, 3).map((s) => shortWhen(new Date(s)));
  return when.length ? `다음: ${when.join(', ')}` : null;
}

/** 카드의 루틴 번호 r<seq> → seq. 모양이 다르면 null */
export function parseRoutineRef(ref: string): number | null {
  const m = /^r([1-9][0-9]{0,5})$/.exec(ref);
  return m ? Number(m[1]) : null;
}
