import { z } from 'zod';

// D-535 발걸음 그림자 표 행 스키마·닫힌 어휘·순수 뽑기.
// 값은 supabase/migrations/047_work_steps.sql과 같다.
// 자유 글(학교 글·웹 글·말 글 원문)은 어떤 칸에도 담지 않는다:
// 코드 칸은 짧은 코드·uuid·work_ref 모양만, scope_label은 학생 과목 표 조회 결과(60자 이하, 제어·영폭 금지)만 통과한다.

/** 'm:'+메시지 uuid, 't:'+작업 uuid, 'e:'+차례 uuid (소문자 uuid만) */
export const WORK_REF = /^[mte]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const workRefSchema = z.string().regex(WORK_REF);

/** ask_ref: 047 check (^[a-z0-9][a-z0-9_.:-]{0,63}$) */
export const ASK_REF = /^[a-z0-9][a-z0-9_.:-]{0,63}$/;
export const askRefSchema = z.string().regex(ASK_REF);

/** label·state: 047 check (^[a-z][a-z0-9_.]{0,39}$) */
export const STEP_CODE = /^[a-z][a-z0-9_.]{0,39}$/;
export const stepStateSchema = z.string().regex(STEP_CODE);

export const STEP_TURN_KINDS = ['student', 'event', 'wake'] as const;
export type StepTurnKind = (typeof STEP_TURN_KINDS)[number];
export const stepTurnKindSchema = z.enum(STEP_TURN_KINDS);

export const STEP_KINDS = [
  'tool_call',
  'tool_result',
  'arrival',
  'wait',
  'blocked',
  'done',
] as const;
export type StepKind = (typeof STEP_KINDS)[number];
export const stepKindSchema = z.enum(STEP_KINDS);

export const STEP_SOURCES = ['student', 'lms', 'web', 'lecture', 'task', 'system'] as const;
export type StepSource = (typeof STEP_SOURCES)[number];
export const stepSourceSchema = z.enum(STEP_SOURCES);

export const STEP_COUNT_KINDS = [
  'exam',
  'assignment',
  'discussion',
  'notice',
  'submission',
  'file',
  'material',
  'deadline',
  'other',
] as const;
export type StepCountKind = (typeof STEP_COUNT_KINDS)[number];
export const stepCountKindSchema = z.enum(STEP_COUNT_KINDS);

/** 047 scope_label: 1~60자, 제어·영폭·방향 제어·BOM 금지 */
export const SCOPE_LABEL_MAX_CHARS = 60;
export const SCOPE_LABEL_FORBIDDEN =
  /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/;
export const scopeLabelSchema = z.string().refine(
  (s) => {
    const len = [...s].length;
    return len >= 1 && len <= SCOPE_LABEL_MAX_CHARS && !SCOPE_LABEL_FORBIDDEN.test(s);
  },
  { message: 'invalid_scope_label' },
);

/**
 * 발걸음이 아닌 내부·응답 도구. toolSpecsFor가 모델에 넘기지만 발걸음 표(TOOL_STEP_LABEL)에서는 뺀다.
 */
export const NON_STEP_TOOLS = ['reply', 'wait'] as const;
export type NonStepToolName = (typeof NON_STEP_TOOLS)[number];
const NON_STEP_TOOL_SET: ReadonlySet<string> = new Set(NON_STEP_TOOLS);

/**
 * 워커 도구 이름 → 학생용 이름표 키 표.
 * services/worker/src/interaction/tools 아래와 interaction.ts toolSpecsFor의 모든 일 도구를 한 줄씩 둔다.
 * 학생에게 보일 한국어 글은 여기서 만들지 않는다(키만).
 */
export const TOOL_STEP_LABEL = {
  deadlines_list: 'check_deadlines',
  attendance_list: 'check_attendance',
  lms_search: 'search_lms',
  lms_open: 'open_lms',
  lms_read: 'read_lms',
  lecture_search: 'search_lecture',
  lecture_open: 'open_lecture',
  search_web: 'search_web',
  fetch_web: 'read_web',
  item_update: 'update_item',
  deadline_add: 'add_deadline',
  fact_record: 'record_fact',
  task_create: 'start_task',
  task_status: 'check_task',
  prefs_update: 'update_prefs',
  proposal_create: 'create_proposal',
  feature_request: 'request_feature',
  alerts_update: 'update_alerts',
  follow_up: 'set_follow_up',
  school_affiliation_remember: 'remember_affiliation',
  school_account_choose: 'choose_account',
  request_school_login: 'request_login',
  remember: 'save_memory',
  forget: 'forget_memory',
  list_memories: 'list_memories',
  schedule_routine: 'schedule_routine',
  list_routines: 'list_routines',
  update_routine: 'update_routine',
  cancel_routine: 'cancel_routine',
  accept_offer: 'accept_offer',
} as const;
export type ToolStepName = keyof typeof TOOL_STEP_LABEL;
export type ToolStepLabel = (typeof TOOL_STEP_LABEL)[ToolStepName];

/**
 * 발걸음 이름표 키 닫힌 집합: 도구 이름표·도착 사건 종류·기다림 종류·막힘 사유·끝남 종류 + 'other'.
 * 모든 키는 047 label 제약(^[a-z][a-z0-9_.]{0,39}$)을 만족한다.
 */
export const STEP_LABELS = [
  // 도구 이름표
  'check_deadlines',
  'check_attendance',
  'search_lms',
  'open_lms',
  'read_lms',
  'search_lecture',
  'open_lecture',
  'search_web',
  'read_web',
  'update_item',
  'add_deadline',
  'record_fact',
  'start_task',
  'check_task',
  'update_prefs',
  'create_proposal',
  'request_feature',
  'update_alerts',
  'set_follow_up',
  'remember_affiliation',
  'choose_account',
  'request_login',
  'save_memory',
  'forget_memory',
  'list_memories',
  'schedule_routine',
  'list_routines',
  'update_routine',
  'cancel_routine',
  'accept_offer',
  // 도착 사건 종류
  'arrival.lms_read',
  'arrival.task_result',
  'arrival.lms_new',
  'arrival.follow_up',
  'arrival.wake',
  'arrival.deadlines',
  'arrival.attendance',
  'arrival.lecture',
  'arrival.handoff',
  'arrival.checkin',
  'arrival.report',
  'arrival.task_delayed',
  // 기다림 종류
  'wait.background_read',
  'wait.task',
  'wait.approval',
  'wait.human',
  'wait.student',
  'wait.follow_up',
  'wait.login',
  // 막힘 사유
  'blocked.login_required',
  'blocked.account_pick',
  'blocked.lms_unavailable',
  'blocked.lms_rate_limit',
  'blocked.permission',
  'blocked.consent_missing',
  'blocked.budget',
  'blocked.demo_mode',
  'blocked.untrusted_args',
  'blocked.not_readable',
  'blocked.login_cooldown',
  'blocked.second_factor',
  'blocked.captcha',
  'blocked.student_step',
  'blocked.handoff_timeout',
  'blocked.bad_password',
  'blocked.no_login_saved',
  'blocked.approval_wait',
  // 끝남 종류
  'done.answered',
  'done.completed',
  'done.not_found',
  'done.handed_off',
  'done.silent',
  'done.cancelled',
  'done.failed',
  // 모르는 값
  'other',
] as const;
export type StepLabel = (typeof STEP_LABELS)[number];
export const stepLabelSchema = z.enum(STEP_LABELS);

/** 047_work_steps.sql과 같은 열의 strictObject 행 스키마 */
export const workStepRowSchema = z.strictObject({
  user_id: z.string().uuid(),
  at: z.string().datetime({ offset: true }).optional(),
  work_ref: workRefSchema,
  ask_ref: askRefSchema.nullable(),
  turn_id: z.string().uuid(),
  turn_kind: stepTurnKindSchema.nullable(),
  step_no: z.number().int().min(1),
  kind: stepKindSchema,
  label: stepLabelSchema.nullable(),
  state: stepStateSchema.nullable(),
  item_count: z.number().int().nonnegative().nullable(),
  source_kind: stepSourceSchema,
  in_message_id: z.string().uuid().nullable(),
  task_id: z.string().uuid().nullable(),
  scope_label: scopeLabelSchema.nullable().optional(),
  count_kind: stepCountKindSchema.nullable().optional(),
});
export type WorkStepRow = z.infer<typeof workStepRowSchema>;

/** reply·wait처럼 발걸음으로 기록하지 않는 도구인지 */
export function isNonStepTool(toolName: string): boolean {
  return NON_STEP_TOOL_SET.has(toolName);
}

/** 도구 이름 → 이름표 키. 발걸음이 아닌 도구(reply·wait)는 null, 표에 없는 도구는 'other' */
export function toolStepLabel(toolName: string): StepLabel | null {
  if (NON_STEP_TOOL_SET.has(toolName)) return null;
  if (Object.prototype.hasOwnProperty.call(TOOL_STEP_LABEL, toolName)) {
    return TOOL_STEP_LABEL[toolName as ToolStepName];
  }
  return 'other';
}

function parseJsonObject(text: string): Record<string, unknown> | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

function listArrayFor(toolName: string, obj: Record<string, unknown>): unknown[] | null {
  switch (toolName) {
    case 'deadlines_list':
      return Array.isArray(obj.items) ? obj.items : null;
    case 'attendance_list':
      if (Array.isArray(obj.items)) return obj.items;
      return Array.isArray(obj.per_course) ? obj.per_course : null;
    case 'lms_read':
    case 'lms_search':
      if (Array.isArray(obj.hits)) return obj.hits;
      return Array.isArray(obj.items) ? obj.items : null;
    case 'lecture_search': {
      const hasQueries = Array.isArray(obj.queries) && obj.queries.length > 0;
      if (hasQueries && Array.isArray(obj.hits)) return obj.hits;
      if (Array.isArray(obj.hits) && obj.hits.length > 0) return obj.hits;
      if (Array.isArray(obj.lectures)) return obj.lectures;
      return Array.isArray(obj.items) ? obj.items : null;
    }
    case 'search_web':
      if (Array.isArray(obj.results)) return obj.results;
      if (Array.isArray(obj.hits)) return obj.hits;
      return Array.isArray(obj.items) ? obj.items : null;
    case 'list_memories':
      if (Array.isArray(obj.memories)) return obj.memories;
      return Array.isArray(obj.items) ? obj.items : null;
    case 'list_routines':
      if (Array.isArray(obj.routines)) return obj.routines;
      return Array.isArray(obj.items) ? obj.items : null;
    default:
      return null;
  }
}

/**
 * 순수 건수 뽑기(AC3): 목록 모양이 알려진 도구 결과 JSON의 배열 길이만 정수로 돌려준다.
 * 그 밖·파싱 실패·음수는 null. 결과 글 속 어떤 문자열도 반환하지 않는다.
 */
export function itemCountOf(toolName: string, resultText: string): number | null {
  const obj = parseJsonObject(resultText);
  if (!obj) return null;
  const list = listArrayFor(toolName, obj);
  if (!list) return null;
  const n = list.length;
  return Number.isInteger(n) && n >= 0 ? n : null;
}

const ROW_KIND_TO_COUNT_KIND: Readonly<Record<string, StepCountKind>> = {
  exam: 'exam',
  assignment: 'assignment',
  discussion: 'discussion',
  notice: 'notice',
  board: 'notice',
  submission: 'submission',
  submission_comment: 'submission',
  file: 'file',
  material: 'material',
  syllabus: 'material',
  lecture: 'material',
  deadline: 'deadline',
  other: 'other',
};

/** 구조 행 종류 값 → 닫힌 count_kind 어휘. 모르면 'other' */
export function stepCountKindOf(raw: unknown): StepCountKind {
  if (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(ROW_KIND_TO_COUNT_KIND, raw)
  ) {
    return ROW_KIND_TO_COUNT_KIND[raw]!;
  }
  return 'other';
}

function rowKindsFrom(list: readonly unknown[]): StepCountKind[] {
  const out: StepCountKind[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const rec = entry as Record<string, unknown>;
    const raw = rec.kind ?? rec.item_type ?? rec.type;
    if (typeof raw === 'string') out.push(stepCountKindOf(raw));
  }
  return out;
}

/**
 * 도구 결과의 구조 값(행 종류)에서 닫힌 count_kind 어휘만 정한다(AC8).
 * 건수가 없는 도구·결과는 null, 행 종류가 섞이거나 모르면 'other'(마감 목록은 'deadline').
 * 제목·본문·웹 요약 같은 외부 글은 읽지 않는다.
 */
export function countKindOf(toolName: string, resultText: string): StepCountKind | null {
  const obj = parseJsonObject(resultText);
  if (!obj) return null;
  const list = listArrayFor(toolName, obj);
  if (!list) return null;
  const kinds = rowKindsFrom(list);
  const unique = new Set(kinds);
  if (toolName === 'deadlines_list') {
    if (unique.size === 1) {
      const [only] = unique;
      if (only && only !== 'other') return only;
    }
    return 'deadline';
  }
  if (unique.size === 1) {
    const [only] = unique;
    return only ?? 'other';
  }
  if (kinds.length === 0 && (toolName === 'lms_read' || toolName === 'lms_search')) {
    if (Array.isArray(obj.searched)) {
      const searchedKinds = new Set(rowKindsFrom(obj.searched));
      if (searchedKinds.size === 1) {
        const [only] = searchedKinds;
        return only ?? 'other';
      }
    }
  }
  return 'other';
}

export type CourseTable =
  | ReadonlyMap<string, string>
  | Readonly<Record<string, string>>
  | readonly { id: string; name: string }[];

function lookupCourseName(id: string, courses: CourseTable): string | null {
  let raw: string | undefined;
  if (courses instanceof Map) {
    raw = courses.get(id);
  } else if (Array.isArray(courses)) {
    raw = courses.find((c) => c.id === id)?.name;
  } else if (Object.prototype.hasOwnProperty.call(courses, id)) {
    raw = (courses as Record<string, string>)[id];
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const parsed = scopeLabelSchema.safeParse(trimmed);
  return parsed.success ? parsed.data : null;
}

function addId(set: Set<string>, value: unknown): void {
  if (typeof value === 'string' && value.length > 0 && value.length <= 128) {
    set.add(value);
  }
}

function courseIdsFromObject(obj: Record<string, unknown>): Set<string> {
  const ids = new Set<string>();
  addId(ids, obj.course_id);
  addId(ids, obj.courseId);
  addId(ids, obj.course_ref);
  if (Array.isArray(obj.course_refs)) {
    for (const ref of obj.course_refs) addId(ids, ref);
  }
  return ids;
}

function singleCourseId(input: {
  courseId?: unknown;
  args?: unknown;
  resultText?: string;
}): string | null {
  if (typeof input.courseId === 'string' && input.courseId.length > 0) {
    return input.courseId;
  }
  if (input.args && typeof input.args === 'object' && !Array.isArray(input.args)) {
    const argIds = courseIdsFromObject(input.args as Record<string, unknown>);
    if (argIds.size === 1) return [...argIds][0]!;
    if (argIds.size > 1) return null;
  }
  if (typeof input.resultText === 'string') {
    const obj = parseJsonObject(input.resultText);
    if (!obj) return null;
    const topIds = courseIdsFromObject(obj);
    if (topIds.size === 1) return [...topIds][0]!;
    if (topIds.size > 1) return null;
    const nested = new Set<string>();
    for (const key of ['courses', 'items', 'hits', 'per_course', 'lectures'] as const) {
      const arr = obj[key];
      if (!Array.isArray(arr)) continue;
      for (const entry of arr) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const rec = entry as Record<string, unknown>;
        addId(nested, rec.course_id);
        addId(nested, rec.courseId);
        addId(nested, rec.course_ref);
        if (key === 'courses') {
          addId(nested, rec.id);
          addId(nested, rec.ref);
        }
      }
    }
    if (nested.size === 1) return [...nested][0]!;
  }
  return null;
}

/**
 * scope_label 채우기(AC8): 도구 인자·결과의 과목 id로 학생 과목 표에서만 이름을 찾는다.
 * 과목 id를 못 찾거나 여럿이 섞이거나 과목 표에 없으면 null. 외부 글 원문(제목·본문·웹 글·자유 course 문자열)은 읽지 않는다.
 */
export function scopeLabelOf(
  input: { courseId?: unknown; args?: unknown; resultText?: string },
  courses: CourseTable | undefined,
): string | null {
  if (!courses) return null;
  const id = singleCourseId(input);
  if (!id) return null;
  return lookupCourseName(id, courses);
}

/** 도구 결과에서 발걸음 행의 파생 칸(label·item_count·count_kind·scope_label)을 한 번에 뽑는다 */
export function toolStepFields(params: {
  toolName: string;
  args?: unknown;
  resultText: string;
  courseId?: unknown;
  courses?: CourseTable;
}): {
  label: StepLabel;
  item_count: number | null;
  count_kind: StepCountKind | null;
  scope_label: string | null;
} | null {
  const label = toolStepLabel(params.toolName);
  if (label === null) return null;
  const item_count = itemCountOf(params.toolName, params.resultText);
  const count_kind = item_count === null ? null : countKindOf(params.toolName, params.resultText);
  const scope_label = scopeLabelOf(
    { courseId: params.courseId, args: params.args, resultText: params.resultText },
    params.courses,
  );
  return { label, item_count, count_kind, scope_label };
}
