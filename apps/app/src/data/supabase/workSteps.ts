// D-537 '일 하나의 발걸음'을 읽는 함수들(화면 없음). 서버 표: supabase/migrations/047_work_steps.sql.
// 앱은 서버 코드를 import하지 않는다. 아래 두 목록은 그 파일의 kind·source_kind check와 같은 값이고,
// workSteps.test.ts가 문자열 배열로 고정한다. 서버 목록이 바뀌면 그 시험이 먼저 깨진다.

export const WORK_STEP_KINDS = [
  'tool_call',
  'tool_result',
  'arrival',
  'wait',
  'blocked',
  'done',
] as const;
export const WORK_STEP_SOURCE_KINDS = [
  'student',
  'lms',
  'web',
  'lecture',
  'task',
  'system',
] as const;
const TURN_KINDS = ['student', 'event', 'wake'] as const;

export type WorkStepKind = (typeof WORK_STEP_KINDS)[number];
export type WorkStepSourceKind = (typeof WORK_STEP_SOURCE_KINDS)[number];

export interface WorkStepRow {
  id: number;
  at: string;
  work_ref: string;
  ask_ref: string | null;
  turn_id: string;
  turn_kind: (typeof TURN_KINDS)[number] | null;
  step_no: number;
  kind: WorkStepKind;
  label: string | null;
  state: string | null;
  item_count: number | null;
  source_kind: WorkStepSourceKind;
  in_message_id: string | null;
  task_id: string | null;
}

export type WorkGroupStatus = 'running' | 'waiting' | 'blocked' | 'done';

export interface WorkGroup {
  workRef: string;
  steps: WorkStepRow[];
  /** 마지막 행에서만 고른다. */
  status: WorkGroupStatus;
  lastAt: string;
}

/** select 칸 목록. scope_label·count_kind는 화면 카드에서 더한다. */
export const WORK_STEP_SELECT =
  'id,at,work_ref,ask_ref,turn_id,turn_kind,step_no,kind,label,state,item_count,source_kind,in_message_id,task_id';

const WORK_REF = /^[mte]:[0-9a-f-]{36}$/;
const ASK_REF = /^[a-z0-9][a-z0-9_.:-]{0,63}$/;
const CODE = /^[a-z][a-z0-9_.]{0,39}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null;
const shaped = (re: RegExp, v: unknown): string | null =>
  typeof v === 'string' && re.test(v) ? v : null;

/** 서버가 준 행 하나를 읽는다. 필수 칸이 없거나 모르는 값이면 null이라 그 행만 버려진다. */
export function toWorkStep(v: unknown): WorkStepRow | null {
  if (typeof v !== 'object' || v === null) return null;
  const r = v as Record<string, unknown>;
  const kind = oneOf(WORK_STEP_KINDS, r.kind);
  const source_kind = oneOf(WORK_STEP_SOURCE_KINDS, r.source_kind);
  const work_ref = shaped(WORK_REF, r.work_ref);
  const turn_id = shaped(UUID, r.turn_id);
  if (!kind || !source_kind || !work_ref || !turn_id) return null;
  if (typeof r.id !== 'number' || !Number.isSafeInteger(r.id)) return null;
  if (typeof r.step_no !== 'number' || !Number.isSafeInteger(r.step_no) || r.step_no < 1) {
    return null;
  }
  if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at))) return null;
  const count = r.item_count;
  return {
    id: r.id,
    at: r.at,
    work_ref,
    ask_ref: shaped(ASK_REF, r.ask_ref),
    turn_id,
    turn_kind: oneOf(TURN_KINDS, r.turn_kind),
    step_no: r.step_no,
    kind,
    label: shaped(CODE, r.label),
    state: shaped(CODE, r.state),
    item_count:
      typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 ? count : null,
    source_kind,
    in_message_id: shaped(UUID, r.in_message_id),
    task_id: shaped(UUID, r.task_id),
  };
}

const byTime = (a: WorkStepRow, b: WorkStepRow) =>
  Date.parse(a.at) - Date.parse(b.at) || a.step_no - b.step_no || a.id - b.id;

/** 일(work_ref)별로 묶는다. 묶음 안은 시간순, 묶음은 마지막 행이 최근인 것이 앞. 상태는 마지막 행에서만 고른다. */
export function groupWorkSteps(rows: readonly WorkStepRow[]): WorkGroup[] {
  // 같은 (turn_id, step_no)는 하나로(Realtime과 다시 읽기가 겹칠 때). 낮은 id를 남긴다.
  const seen = new Map<string, WorkStepRow>();
  for (const r of rows) {
    const k = `${r.turn_id}#${r.step_no}`;
    const old = seen.get(k);
    if (!old || r.id < old.id) seen.set(k, r);
  }
  const byRef = new Map<string, WorkStepRow[]>();
  for (const r of seen.values()) {
    const list = byRef.get(r.work_ref);
    if (list) list.push(r);
    else byRef.set(r.work_ref, [r]);
  }
  const groups: WorkGroup[] = [];
  for (const [workRef, steps] of byRef) {
    steps.sort(byTime);
    const last = steps[steps.length - 1]!;
    groups.push({
      workRef,
      steps,
      status:
        last.kind === 'done'
          ? 'done'
          : last.kind === 'blocked'
            ? 'blocked'
            : last.kind === 'wait'
              ? 'waiting'
              : 'running',
      lastAt: last.at,
    });
  }
  return groups.sort(
    (a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt) || (a.workRef < b.workRef ? 1 : -1),
  );
}

/** Realtime 행 하나를 합친다. 같은 id가 있으면 바꾸고 없으면 더한다. 읽기를 통과한 행만. */
export function mergeStep(rows: readonly WorkStepRow[], record: unknown): WorkStepRow[] {
  const next = toWorkStep(record);
  if (!next) return [...rows];
  const i = rows.findIndex((r) => r.id === next.id);
  if (i < 0) return [...rows, next];
  const out = [...rows];
  out[i] = next;
  return out;
}
