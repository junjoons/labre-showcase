import { useCallback, useEffect, useRef, useState } from 'react';
import { seoulYmd, weekStart } from '../../../../../packages/shared/src/date/seoul';
import type { DataProvider, DeadlineItem, OverdueSummary, WeekReminder } from '../../data/types';
import { useData } from '../../data/useData';

const DAY_MS = 86_400_000;
const ENDED_WINDOW_DAYS = 7;
const NEXT_SUNDAY_OFFSET = 13;

const EMPTY_OVERDUE: OverdueSummary = { items: [], total: 0 };

export type ScheduleDataSource = Pick<
  DataProvider,
  'now' | 'getOverdue' | 'getSchedule' | 'getUndated' | 'getScheduleReminders'
>;

export interface ScheduleRange {
  fromYmd: string;
  toYmd: string;
}

export interface ScheduleData {
  overdue: OverdueSummary;
  items: DeadlineItem[];
  undated: DeadlineItem[];
  reminders: WeekReminder[];
  now: Date;
}

export type ScheduleState =
  | { status: 'loading'; data: null; refreshing: false }
  | { status: 'ready'; data: ScheduleData; refreshing: boolean };

function addDaysYmd(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 목록이 읽을 서울 날짜 범위: 오늘 앞 7일 ~ 다음 주 일요일. */
export function scheduleFetchRange(now: Date): ScheduleRange {
  const todayYmd = seoulYmd(now);
  const thisMonday = weekStart(now);
  return {
    fromYmd: addDaysYmd(todayYmd, -ENDED_WINDOW_DAYS),
    toYmd: addDaysYmd(thisMonday, NEXT_SUNDAY_OFFSET),
  };
}

/** 이미 읽은 날짜 구간들(정렬·병합됨) 안에 target 구간이 완전히 포함되는지 검사한다(D-526). */
export function isRangeCovered(covered: readonly ScheduleRange[], target: ScheduleRange): boolean {
  return covered.some((r) => r.fromYmd <= target.fromYmd && r.toYmd >= target.toYmd);
}

/** 새 구간을 합쳐 겹치거나 바로 이어지는 구간들을 하나로 정리한다(D-526). */
export function mergeRanges(
  covered: readonly ScheduleRange[],
  added: ScheduleRange,
): ScheduleRange[] {
  const sorted = [...covered, added].sort(
    (a, b) => a.fromYmd.localeCompare(b.fromYmd) || a.toYmd.localeCompare(b.toYmd),
  );
  const merged: ScheduleRange[] = [];
  for (const r of sorted) {
    const prev = merged[merged.length - 1];
    if (!prev) {
      merged.push({ ...r });
      continue;
    }
    if (addDaysYmd(prev.toYmd, 1) >= r.fromYmd) {
      if (r.toYmd > prev.toYmd) {
        prev.toYmd = r.toYmd;
      }
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

function mergeById<T extends { id: string }>(existing: readonly T[], incoming: readonly T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of existing) byId.set(item.id, item);
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

/** 읽기 실패를 구분해서 돌려준다. 다시 읽을 때 실패한 조각은 이전 값을 유지하는 데 쓴다. */
function attempt<T>(fn: () => Promise<T>, fallback: T): Promise<{ value: T; ok: boolean }> {
  return Promise.resolve()
    .then(fn)
    .then(
      (value) => ({ value, ok: true }),
      () => ({ value: fallback, ok: false }),
    );
}

function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  return Promise.resolve()
    .then(fn)
    .catch(() => fallback);
}

async function fetchRangeSlice(
  source: ScheduleDataSource,
  range: ScheduleRange,
): Promise<{ items: DeadlineItem[]; reminders: WeekReminder[]; ok: boolean }> {
  let ok = true;
  const [items, reminders] = await Promise.all([
    Promise.resolve()
      .then(() => source.getSchedule(range.fromYmd, range.toYmd))
      .catch(() => {
        ok = false;
        return [] as DeadlineItem[];
      }),
    Promise.resolve()
      .then(() => source.getScheduleReminders(range.fromYmd, range.toYmd))
      .catch(() => {
        ok = false;
        return [] as WeekReminder[];
      }),
  ]);
  return { items, reminders, ok };
}

/** 4종 조회를 한 번에 읽는다. 어느 하나가 실패해도 나머지는 그대로 돌려준다. range를 주면 그 범위로 읽는다. */
export async function fetchScheduleData(
  source: ScheduleDataSource,
  range?: ScheduleRange,
): Promise<ScheduleData> {
  const now = source.now();
  const { fromYmd, toYmd } = range ?? scheduleFetchRange(now);
  const [overdue, items, undated, reminders] = await Promise.all([
    safe(() => source.getOverdue(), EMPTY_OVERDUE),
    safe(() => source.getSchedule(fromYmd, toYmd), [] as DeadlineItem[]),
    safe(() => source.getUndated(), [] as DeadlineItem[]),
    safe(() => source.getScheduleReminders(fromYmd, toYmd), [] as WeekReminder[]),
  ]);
  return { overdue, items, undated, reminders, now };
}

export interface ScheduleController {
  load: (range?: ScheduleRange) => Promise<void>;
  /** 다시 읽기(D-527). 이미 읽는 중이면 그 읽기를 그대로 돌려주고 새 요청을 만들지 않는다. */
  reload: () => Promise<void>;
  /** 추가 날짜 범위(달력 월 이동 등)를 읽어 합친다. 이미 읽은 범위는 다시 읽지 않는다. */
  loadRange: (range: ScheduleRange) => Promise<void>;
  dispose: () => void;
  getState: () => ScheduleState;
}

/**
 * 첫 읽기·다시 읽기(reload)·달력 범위 추가 읽기(loadRange) 상태를 관리한다.
 * - 처음 읽는 중에는 data가 null(빈 화면을 그리지 않음).
 * - 이미 목록이 있을 때 reload하면 이전 data를 유지한 채 refreshing만 켠다.
 * - 더 늦게 시작한 load가 있으면 이전 응답은 버린다.
 * - 이미 목록이 있을 때 일부 읽기가 실패하면 그 조각은 이전 값을 그대로 둔다(조용히 넘어감).
 * - reload는 읽는 중에 다시 부르면 같은 읽기를 돌려준다(중복 요청 없음).
 * - loadRange는 이미 읽은 범위를 다시 부르지 않고, 새 범위의 일정·알림을 기존 data에 합친다.
 */
export function createScheduleController(
  source: ScheduleDataSource,
  onChange: (next: ScheduleState) => void,
): ScheduleController {
  let state: ScheduleState = { status: 'loading', data: null, refreshing: false };
  let seq = 0;
  let alive = true;
  let covered: ScheduleRange[] = [];
  const inFlight = new Map<string, Promise<void>>();
  let reloading: Promise<void> | null = null;
  let pendingSlices: {
    seq: number;
    range: ScheduleRange;
    items: DeadlineItem[];
    reminders: WeekReminder[];
    ok: boolean;
  }[] = [];

  const emit = (next: ScheduleState) => {
    state = next;
    onChange(next);
  };

  const load = async (range?: ScheduleRange): Promise<void> => {
    if (!alive) return;
    const id = ++seq;
    const prev = state.status === 'ready' ? state.data : null;
    const prevCovered = covered;
    covered = [];
    inFlight.clear();
    pendingSlices = [];
    const targetRange = range ?? scheduleFetchRange(source.now());
    if (state.status === 'ready') {
      emit({ status: 'ready', data: state.data, refreshing: true });
    }
    const now = source.now();
    const [overdueRes, slice, undatedRes] = await Promise.all([
      attempt(() => source.getOverdue(), EMPTY_OVERDUE),
      fetchRangeSlice(source, targetRange),
      attempt(() => source.getUndated(), [] as DeadlineItem[]),
    ]);
    if (!alive || id !== seq) return;
    const overdue = !overdueRes.ok && prev ? prev.overdue : overdueRes.value;
    const undated = !undatedRes.ok && prev ? prev.undated : undatedRes.value;
    let items = slice.items;
    let reminders = slice.reminders;
    if (!slice.ok && prev) {
      // 다시 읽다 실패하면 이전 일정·알림과 읽은 범위를 그대로 둔다.
      items = prev.items;
      reminders = prev.reminders;
      covered = prevCovered;
    } else if (slice.ok) {
      covered = mergeRanges(covered, targetRange);
    }
    for (const pending of pendingSlices) {
      if (pending.seq !== id) continue;
      items = mergeById(items, pending.items);
      reminders = mergeById(reminders, pending.reminders);
      if (pending.ok) {
        covered = mergeRanges(covered, pending.range);
      }
    }
    pendingSlices = [];
    emit({ status: 'ready', data: { overdue, items, undated, reminders, now }, refreshing: false });
  };

  const reload = (): Promise<void> => {
    if (reloading) return reloading;
    const p = load().finally(() => {
      if (reloading === p) reloading = null;
    });
    reloading = p;
    return p;
  };

  const loadRange = (range: ScheduleRange): Promise<void> => {
    if (!alive) return Promise.resolve();
    if (range.fromYmd > range.toYmd) return Promise.resolve();
    if (isRangeCovered(covered, range)) return Promise.resolve();
    if (seq === 0 && state.status === 'loading') {
      return load(range);
    }

    const key = `${range.fromYmd}..${range.toYmd}`;
    const existing = inFlight.get(key);
    if (existing) return existing;

    const currentSeq = seq;
    const promise = (async () => {
      const slice = await fetchRangeSlice(source, range);
      if (!alive || currentSeq !== seq) return;
      if (state.status !== 'ready') {
        pendingSlices.push({
          seq: currentSeq,
          range,
          items: slice.items,
          reminders: slice.reminders,
          ok: slice.ok,
        });
        return;
      }
      if (slice.ok) {
        covered = mergeRanges(covered, range);
      }
      const nextData: ScheduleData = {
        ...state.data,
        items: mergeById(state.data.items, slice.items),
        reminders: mergeById(state.data.reminders, slice.reminders),
      };
      emit({ status: 'ready', data: nextData, refreshing: state.refreshing });
    })().finally(() => {
      if (inFlight.get(key) === promise) {
        inFlight.delete(key);
      }
    });

    inFlight.set(key, promise);
    return promise;
  };

  return {
    load,
    reload,
    loadRange,
    dispose: () => {
      alive = false;
      inFlight.clear();
    },
    getState: () => state,
  };
}

/** 일정 목록·달력 데이터를 읽는 훅(D-523·D-526). range를 주거나 loadRange를 부르면 그 범위를 추가로 읽는다(중복 범위 생략). */
export function useSchedule(range?: ScheduleRange): {
  state: ScheduleState;
  reload: () => Promise<void>;
  loadRange: (next: ScheduleRange) => Promise<void>;
} {
  const data = useData();
  const [state, setState] = useState<ScheduleState>({
    status: 'loading',
    data: null,
    refreshing: false,
  });
  const controllerRef = useRef<ScheduleController | null>(null);
  const fromYmd = range?.fromYmd;
  const toYmd = range?.toYmd;

  useEffect(() => {
    setState({ status: 'loading', data: null, refreshing: false });
    const controller = createScheduleController(data, setState);
    controllerRef.current = controller;
    void controller.reload();
    return () => {
      controller.dispose();
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [data]);

  useEffect(() => {
    if (!fromYmd || !toYmd) return;
    const controller = controllerRef.current;
    if (controller) {
      void controller.loadRange({ fromYmd, toYmd });
    }
  }, [data, fromYmd, toYmd]);

  const reload = useCallback(() => {
    return controllerRef.current ? controllerRef.current.reload() : Promise.resolve();
  }, []);

  const loadRange = useCallback((next: ScheduleRange) => {
    return controllerRef.current ? controllerRef.current.loadRange(next) : Promise.resolve();
  }, []);

  return { state, reload, loadRange };
}
