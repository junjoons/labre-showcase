import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { DeadlineItem } from '../../data/types';
import { FOCUS_RELOAD_MIN_GAP_MS, runPullRefresh, shouldReloadOnFocus } from './refreshPolicy';
import { createScheduleController, type ScheduleDataSource } from './useSchedule';

const NOW_MON = new Date('2026-12-07T04:45:00Z');

const deadline = (id: string): DeadlineItem => ({
  id,
  title: id,
  ymd: '2026-12-09',
  time: '23:59',
  source: 'LMS',
  itemKind: 'assignment',
  tag: '일반',
  todo: '제출',
  why: '',
  originalUrl: 'https://lms.example.com/1',
  confidence: 1,
});

function fakeSource(rows: { current: DeadlineItem[] }, counts = { schedule: 0 }) {
  const fail = { on: false };
  const source: ScheduleDataSource = {
    now: () => NOW_MON,
    getOverdue: async () => ({ items: [], total: 0 }),
    getSchedule: async () => {
      counts.schedule += 1;
      if (fail.on) throw new Error('offline');
      return rows.current;
    },
    getUndated: async () => [],
    getScheduleReminders: async () => [],
  };
  return { source, counts, fail };
}

describe('shouldReloadOnFocus(D-527): 경계', () => {
  it('첫 화면 열림은 다시 읽지 않는다', () => {
    expect(shouldReloadOnFocus({ lastLoadedAt: null, now: 1000, firstFocus: true })).toBe(false);
    expect(shouldReloadOnFocus({ lastLoadedAt: 0, now: 99_999, firstFocus: true })).toBe(false);
  });

  it('기본 간격은 5초이고 5초 이상이면 읽는다', () => {
    expect(FOCUS_RELOAD_MIN_GAP_MS).toBe(5_000);
    const base = { lastLoadedAt: 10_000, firstFocus: false };
    expect(shouldReloadOnFocus({ ...base, now: 14_999 })).toBe(false);
    expect(shouldReloadOnFocus({ ...base, now: 15_000 })).toBe(true);
    expect(shouldReloadOnFocus({ ...base, now: 60_000 })).toBe(true);
  });

  it('첫 포커스도 같은 규칙을 따른다: 마지막 읽기가 5초 넘었으면 읽고 안이면 읽지 않는다(D-566)', () => {
    expect(shouldReloadOnFocus({ lastLoadedAt: 10_000, now: 14_999 })).toBe(false);
    expect(shouldReloadOnFocus({ lastLoadedAt: 10_000, now: 15_000 })).toBe(true);
    expect(shouldReloadOnFocus({ lastLoadedAt: null, now: 1 })).toBe(true);
  });

  it('minGapMs를 주면 그 값을 따른다', () => {
    const base = { lastLoadedAt: 0, firstFocus: false, minGapMs: 1000 };
    expect(shouldReloadOnFocus({ ...base, now: 999 })).toBe(false);
    expect(shouldReloadOnFocus({ ...base, now: 1000 })).toBe(true);
  });

  it('아직 읽은 적이 없으면(첫 열림이 아닐 때) 읽는다', () => {
    expect(shouldReloadOnFocus({ lastLoadedAt: null, now: 1, firstFocus: false })).toBe(true);
  });
});

describe('runPullRefresh(D-527): 당겨서 새로고침', () => {
  it('진행 중에는 표시를 켜고 끝나면 끈다', async () => {
    let busy = false;
    const marks: boolean[] = [];
    const reload = vi.fn(async () => undefined);
    await runPullRefresh({
      reload,
      isBusy: () => busy,
      setBusy: (b) => {
        busy = b;
        marks.push(b);
      },
    });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(marks).toEqual([true, false]);
  });

  it('이미 진행 중이면 중복 요청을 만들지 않는다', async () => {
    const reload = vi.fn(async () => undefined);
    await runPullRefresh({ reload, isBusy: () => true, setBusy: () => undefined });
    expect(reload).not.toHaveBeenCalled();
  });

  it('읽기가 던져도 표시는 꺼지고 오류는 밖으로 나오지 않는다', async () => {
    let busy = false;
    await expect(
      runPullRefresh({
        reload: async () => {
          throw new Error('x');
        },
        isBusy: () => busy,
        setBusy: (b) => {
          busy = b;
        },
      }),
    ).resolves.toBeUndefined();
    expect(busy).toBe(false);
  });
});

describe('reload(D-527): 컨트롤러', () => {
  it('읽는 중에 reload를 다시 부르면 같은 읽기를 돌려주고 요청은 한 번뿐이다', async () => {
    const rows = { current: [deadline('a')] };
    const { source, counts } = fakeSource(rows);
    const ctrl = createScheduleController(source, () => undefined);
    const p1 = ctrl.reload();
    const p2 = ctrl.reload();
    expect(p2).toBe(p1);
    await p1;
    expect(counts.schedule).toBe(1);
    // 끝난 뒤에는 새 읽기가 시작된다
    await ctrl.reload();
    expect(counts.schedule).toBe(2);
  });

  it('다시 읽기가 실패하면 이전 목록을 그대로 두고 refreshing이 꺼진다', async () => {
    const rows = { current: [deadline('keep')] };
    const { source, fail } = fakeSource(rows);
    const ctrl = createScheduleController(source, () => undefined);
    await ctrl.reload();
    expect(ctrl.getState().data?.items.map((i) => i.id)).toEqual(['keep']);

    fail.on = true;
    await ctrl.reload();
    const s = ctrl.getState();
    expect(s.status).toBe('ready');
    expect(s.refreshing).toBe(false);
    expect(s.data?.items.map((i) => i.id)).toEqual(['keep']);
  });

  it('다시 읽는 동안 이전 목록을 지우지 않는다', async () => {
    const rows = { current: [deadline('old')] };
    const { source } = fakeSource(rows);
    const seen: (string[] | null)[] = [];
    const ctrl = createScheduleController(source, (s) =>
      seen.push(s.data ? s.data.items.map((i) => i.id) : null),
    );
    await ctrl.reload();
    rows.current = [deadline('old'), deadline('new')];
    await ctrl.reload();
    expect(seen.every((x) => x !== null)).toBe(true);
    expect(seen[seen.length - 1]).toEqual(['old', 'new']);
  });
});

describe('대화에서 등록한 일정이 일정 탭에 보인다(D-527)', () => {
  it('등록 전 목록을 읽은 뒤 데이터가 바뀌고 포커스가 다시 오면 새 행이 나온다', async () => {
    const rows = { current: [deadline('before')] };
    const { source, counts } = fakeSource(rows);
    const ctrl = createScheduleController(source, () => undefined);
    const t0 = 1_000_000;

    // 탭이 처음 만들어질 때 읽는다(첫 포커스는 다시 읽지 않는다).
    await ctrl.reload();
    expect(shouldReloadOnFocus({ lastLoadedAt: t0, now: t0, firstFocus: true })).toBe(false);
    expect(ctrl.getState().data?.items.map((i) => i.id)).toEqual(['before']);

    // 대화에서 일정이 등록된다(deadline_saved).
    rows.current = [deadline('before'), deadline('saved-in-chat')];

    // 바로 다시 들어오면(5초 안) 읽지 않고, 5초 뒤 들어오면 읽는다.
    expect(shouldReloadOnFocus({ lastLoadedAt: t0, now: t0 + 1000, firstFocus: false })).toBe(
      false,
    );
    const again = shouldReloadOnFocus({ lastLoadedAt: t0, now: t0 + 6000, firstFocus: false });
    expect(again).toBe(true);
    if (again) await ctrl.reload();

    expect(ctrl.getState().data?.items.map((i) => i.id)).toEqual(['before', 'saved-in-chat']);
    expect(counts.schedule).toBe(2);
  });
});

describe('WeekScreen 연결(D-527)', () => {
  const src = readFileSync(fileURLToPath(new URL('./WeekScreen.tsx', import.meta.url)), 'utf8');

  it('포커스를 받아 정책으로 다시 읽고, 스크롤 뷰에 RefreshControl(accent)을 단다', () => {
    expect(src).toContain('useFocusEffect');
    expect(src).toContain('shouldReloadOnFocus');
    expect(src).toContain('runPullRefresh');
    expect(src).toContain('<RefreshControl');
    expect(src).toContain('tintColor={colors.accent}');
    expect(src).toContain('refreshControl={');
  });

  it('첫 포커스를 건너뛰지 않고, [목록|달력] 캡슐은 스크롤 뷰 밖에 떠 있다(D-566)', () => {
    expect(src).not.toContain('firstFocusRef');
    expect(src.indexOf('<ViewSwitch')).toBeGreaterThan(src.indexOf('</ScrollView>'));
    expect(src).toContain('onContentSizeChange={handleContentSizeChange}');
  });
});
