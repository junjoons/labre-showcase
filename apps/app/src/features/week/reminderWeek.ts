import {
  dateToSeoulLocal,
  occurrences,
  parseRRule,
} from '../../../../../packages/shared/src/date/rrule';
import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import type {
  RoutineRunStatus,
  RoutineStatus,
  RoutineTrigger,
} from '../../../../../packages/shared/src/schema/routine';
import type { WeekReminder } from '../../data/types';

const DAY_MS = 86_400_000;

export interface ReminderRoutineRow {
  id: string;
  seq: number;
  title: string;
  status: RoutineStatus;
  trigger_type: RoutineTrigger;
  run_at: string | null;
  rrule: string | null;
  dtstart_local: string | null;
  until_at: string | null;
}

export interface ReminderRunRow {
  routine_id: string;
  occurrence_key: string;
  scheduled_for: string;
  status: RoutineRunStatus;
}

function toReminder(
  r: ReminderRoutineRow,
  occurrenceKey: string,
  at: Date,
  nowMs: number,
): WeekReminder {
  const local = dateToSeoulLocal(at);
  return {
    id: `${r.id}:${occurrenceKey}`,
    routineId: r.id,
    seq: r.seq,
    title: r.title,
    ymd: seoulYmd(at),
    time: local.slice(11, 16),
    at: at.toISOString(),
    trigger: r.trigger_type,
    past: at.getTime() < nowMs,
  };
}

/**
 * routines·routine_runs 행을 [fromIso, toIso) 범위의 WeekReminder[]로 펼친다.
 * - active·completed 루틴만 포함한다(paused·cancelled·failed 제외).
 * - once: run_at이 [from, to) 안이면 1건.
 * - recurring: parseRRule·occurrences로 [from, to) 회차를 뽑고, until_at 이후와
 *   같은 회차(occurrence_key 'at:<ISO>' 또는 scheduled_for 시각)가 skipped·cancelled인 행은 뺀다.
 * - event: routine_runs에서 scheduled_for가 [from, to)이고 status가 pending·sent인 행만.
 */
export function expandWeekReminders(
  routines: readonly ReminderRoutineRow[],
  runs: readonly ReminderRunRow[],
  fromIso: string,
  toIso: string,
  nowIso: string,
): WeekReminder[] {
  const fromMs = Date.parse(fromIso);
  const toMs = Date.parse(toIso);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs) || Number.isNaN(nowMs) || fromMs >= toMs) {
    return [];
  }

  const allowed = routines.filter((r) => r.status === 'active' || r.status === 'completed');
  const allowedById = new Map<string, ReminderRoutineRow>();
  for (const r of allowed) allowedById.set(r.id, r);

  // 반복 회차 제외 대조: occurrence_key('at:<ISO>')와 scheduled_for 시각(ms) 둘 다 확인한다.
  const excludedByRoutine = new Map<string, { keys: Set<string>; times: Set<number> }>();
  for (const run of runs) {
    if (run.status !== 'skipped' && run.status !== 'cancelled') continue;
    let bucket = excludedByRoutine.get(run.routine_id);
    if (!bucket) {
      bucket = { keys: new Set(), times: new Set() };
      excludedByRoutine.set(run.routine_id, bucket);
    }
    bucket.keys.add(run.occurrence_key);
    const t = Date.parse(run.scheduled_for);
    if (!Number.isNaN(t)) bucket.times.add(t);
  }

  const out: WeekReminder[] = [];
  const limit = Math.max(7, Math.ceil((toMs - fromMs) / DAY_MS) + 1);

  for (const r of allowed) {
    if (r.trigger_type === 'once') {
      if (!r.run_at) continue;
      const t = Date.parse(r.run_at);
      if (Number.isNaN(t) || t < fromMs || t >= toMs) continue;
      const at = new Date(t);
      out.push(toReminder(r, `at:${at.toISOString()}`, at, nowMs));
    } else if (r.trigger_type === 'recurring') {
      if (!r.rrule || !r.dtstart_local) continue;
      const rule = parseRRule(r.rrule);
      if (!rule) continue;
      const parsedUntil = r.until_at ? Date.parse(r.until_at) : Number.POSITIVE_INFINITY;
      const untilMs = Number.isNaN(parsedUntil) ? Number.POSITIVE_INFINITY : parsedUntil;
      const excluded = excludedByRoutine.get(r.id);
      const slots = occurrences(rule, r.dtstart_local.slice(0, 16), {
        after: new Date(fromMs - 1),
        limit,
      });
      for (const at of slots) {
        const t = at.getTime();
        if (t >= toMs || t > untilMs) break;
        const key = `at:${at.toISOString()}`;
        if (excluded && (excluded.keys.has(key) || excluded.times.has(t))) continue;
        out.push(toReminder(r, key, at, nowMs));
      }
    }
  }

  for (const run of runs) {
    if (run.status !== 'pending' && run.status !== 'sent') continue;
    const r = allowedById.get(run.routine_id);
    if (!r || r.trigger_type !== 'event') continue;
    const t = Date.parse(run.scheduled_for);
    if (Number.isNaN(t) || t < fromMs || t >= toMs) continue;
    out.push(toReminder(r, run.occurrence_key, new Date(t), nowMs));
  }

  out.sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.seq - b.seq || a.id.localeCompare(b.id),
  );
  return out;
}
