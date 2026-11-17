// lecture_items·lecture_notes 행(PostgREST 응답)을 앱 모양으로. 모르는 값은 버리거나 안전한 쪽으로 둔다.
import type {
  LectureItem,
  LectureItemKind,
  LectureItemStatus,
  LectureMark,
  LectureNotes,
} from '../lecture';

const KST = 9 * 3600000;
const KINDS: LectureItemKind[] = ['quiz', 'exam', 'assignment', 'notice', 'change', 'other'];
const STATUSES: LectureItemStatus[] = ['pending', 'approved', 'ignored', 'registered', 'failed'];

export const LECTURE_ITEM_SELECT =
  'id,recording_id,kind,title,quote,start_ms,resolved_date,resolved_time,date_candidates,checks,lms_conflict,confidence,needs_confirmation,status,chosen_date,registered_item_id,reminder_routine_seq,reminder_error';
export const LECTURE_NOTES_SELECT = 'quick_review,detailed_notes,marked_moments';

export interface LectureItemRow {
  id: string;
  recording_id: string;
  kind: string;
  title: string;
  quote: string;
  start_ms: number;
  resolved_date: string | null;
  resolved_time: string | null;
  date_candidates: unknown;
  checks: unknown;
  lms_conflict: unknown;
  confidence: number | string;
  needs_confirmation: boolean | null;
  status: string;
  chosen_date: string | null;
  registered_item_id: string | null;
  reminder_routine_seq: number | null;
  reminder_error: string | null;
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

/** lms_conflict.due_at(ISO)의 서울 날짜. 모양이 틀리면 null. */
function lmsYmd(v: unknown): string | null {
  const due = (v as { due_at?: unknown } | null)?.due_at;
  if (typeof due !== 'string' || Number.isNaN(Date.parse(due))) return null;
  return new Date(Date.parse(due) + KST).toISOString().slice(0, 10);
}

/** 모르는 상태의 행은 버린다(화면이 결정 버튼을 잘못 보이지 않게). */
export function toLectureItem(r: LectureItemRow): LectureItem | null {
  if (!STATUSES.includes(r.status as LectureItemStatus)) return null;
  const kind = KINDS.includes(r.kind as LectureItemKind) ? (r.kind as LectureItemKind) : 'other';
  return {
    id: r.id,
    recordingId: r.recording_id,
    kind,
    title: r.title,
    quote: r.quote,
    startMs: r.start_ms,
    resolvedDate: r.resolved_date,
    // time 칸은 'HH:mm:ss'로 온다
    resolvedTime: r.resolved_time ? r.resolved_time.slice(0, 5) : null,
    dateCandidates: strings(r.date_candidates),
    checks: strings(r.checks),
    lmsPreviousYmd: lmsYmd(r.lms_conflict),
    confidence: Number(r.confidence),
    needsConfirmation: r.needs_confirmation === true,
    status: r.status as LectureItemStatus,
    chosenDate: r.chosen_date,
    registeredItemId: r.registered_item_id,
    reminderSeq: r.reminder_routine_seq,
    reminderError: r.reminder_error,
  };
}

export interface LectureNotesRow {
  quick_review: unknown;
  detailed_notes: string | null;
  marked_moments: unknown;
}

/** marked_moments 원소: {at_ms[], start_ms, summary, is_actionable}. 위치는 표시한 시각(at_ms[0]), 없으면 구간 시작. */
function toMark(m: unknown): LectureMark | null {
  if (typeof m !== 'object' || m === null) return null;
  const o = m as Record<string, unknown>;
  const at = Array.isArray(o.at_ms) && typeof o.at_ms[0] === 'number' ? o.at_ms[0] : o.start_ms;
  if (typeof at !== 'number' || !Number.isFinite(at)) return null;
  return {
    atMs: at,
    summary: typeof o.summary === 'string' ? o.summary : '',
    actionable: o.is_actionable === true,
  };
}

export function toLectureNotes(r: LectureNotesRow): LectureNotes {
  const marks = Array.isArray(r.marked_moments) ? r.marked_moments : [];
  return {
    quickReview: strings(r.quick_review),
    detailedNotes: r.detailed_notes ?? '',
    marks: marks.map(toMark).filter((m): m is LectureMark => m !== null),
  };
}
