import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { createQaWeekProvider } from '../../data/qaWeekFixture';
import type { DeadlineItem, OverdueSummary, WeekReminder } from '../../data/types';
import {
  buildCalendar,
  CALENDAR_TOKENS,
  defaultSelectedYmdForMonth,
  monthRange,
  shiftMonth,
  VIEW_SWITCH_OPTIONS,
  viewSwitchTabs,
} from './calendarModel';
import {
  buildSchedule,
  scheduleDetailHref,
  scheduleDetailId,
  type ScheduleFilter,
} from './scheduleModel';
import {
  CALENDAR_VIEW_TOKENS,
  CHIP_TOKENS,
  EMPTY_TOKENS,
  ENDED_TOKENS,
  FOOTER_TOKENS,
  HEADER_TOKENS,
  OVERDUE_TAG_TOKENS,
  ROW_STYLE_TOKENS,
  ROW_TOKENS,
  SCREEN_TOKENS,
  SECTION_TOKENS,
  TILE,
  VIEW_SWITCH_TOKENS,
} from './scheduleTokens';
import {
  createScheduleController,
  fetchScheduleData,
  isRangeCovered,
  mergeRanges,
  scheduleFetchRange,
  type ScheduleDataSource,
  type ScheduleState,
} from './useSchedule';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const at = (f: string) => fileURLToPath(new URL(f, import.meta.url));

const NOW_MON = new Date('2026-12-07T04:45:00Z'); // 2026-12-07(월) 13:45 서울

const sampleDeadline = (overrides: Partial<DeadlineItem> = {}): DeadlineItem => ({
  id: 'dl-1',
  title: '과제 1',
  ymd: '2026-12-07',
  time: '23:59',
  source: 'LMS',
  itemKind: 'assignment',
  tag: '일반',
  todo: '제출',
  why: '',
  originalUrl: 'https://lms.example.com/1',
  confidence: 1,
  ...overrides,
});

const sampleReminder = (overrides: Partial<WeekReminder> = {}): WeekReminder => ({
  id: 'rem-r1:at:2026-12-09T09:00:00.000Z',
  routineId: 'rem-r1',
  seq: 1,
  title: '도서관 책 반납',
  ymd: '2026-12-09',
  time: '18:00',
  at: '2026-12-09T18:00:00+09:00',
  trigger: 'once',
  past: false,
  ...overrides,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useSchedule(AC2): 날짜 범위·일부 실패·읽는 중·reload', () => {
  it('서울 기준 오늘 앞 7일 ~ 다음 주 일요일 범위를 계산한다', () => {
    // 2026-12-07 월 13:45 서울 → 11/30 ~ 12/20
    expect(scheduleFetchRange(NOW_MON)).toEqual({
      fromYmd: '2026-11-30',
      toYmd: '2026-12-20',
    });

    // 2026-12-13 일 13:45 서울 → 12/06 ~ 12/20
    expect(scheduleFetchRange(new Date('2026-12-13T04:45:00Z'))).toEqual({
      fromYmd: '2026-12-06',
      toYmd: '2026-12-20',
    });

    // 자정 경계: UTC 12/07 15:00 = 서울 12/08 화 00:00 → 12/01 ~ 12/20
    expect(scheduleFetchRange(new Date('2026-12-07T15:00:00Z'))).toEqual({
      fromYmd: '2026-12-01',
      toYmd: '2026-12-20',
    });
  });

  it('4종 조회를 같은 범위로 한 번에 부른다', async () => {
    const overdue: OverdueSummary = {
      items: [sampleDeadline({ id: 'ov-1', ymd: '2026-11-13' })],
      total: 1,
    };
    const items = [sampleDeadline({ id: 'it-1' })];
    const undated = [sampleDeadline({ id: 'un-1', undated: true, ymd: '', time: '' })];
    const reminders = [sampleReminder()];

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: vi.fn(async () => overdue),
      getSchedule: vi.fn(async () => items),
      getUndated: vi.fn(async () => undated),
      getScheduleReminders: vi.fn(async () => reminders),
    };

    const result = await fetchScheduleData(source);
    expect(source.getOverdue).toHaveBeenCalledTimes(1);
    expect(source.getSchedule).toHaveBeenCalledWith('2026-11-30', '2026-12-20');
    expect(source.getUndated).toHaveBeenCalledTimes(1);
    expect(source.getScheduleReminders).toHaveBeenCalledWith('2026-11-30', '2026-12-20');
    expect(result).toEqual({ overdue, items, undated, reminders, now: NOW_MON });
  });

  it('일부 실패: 알림·마감일 없음이 실패해도 지난 마감과 일정은 그대로 보인다', async () => {
    const overdue: OverdueSummary = {
      items: [sampleDeadline({ id: 'ov-1', ymd: '2026-11-13' })],
      total: 1,
    };
    const items = [sampleDeadline({ id: 'it-1' })];

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: async () => overdue,
      getSchedule: async () => items,
      getUndated: async () => {
        throw new Error('undated failed');
      },
      getScheduleReminders: async () => {
        throw new Error('reminders failed');
      },
    };

    const result = await fetchScheduleData(source);
    expect(result.overdue).toEqual(overdue);
    expect(result.items).toEqual(items);
    expect(result.undated).toEqual([]);
    expect(result.reminders).toEqual([]);
  });

  it('일부 실패: 지난 마감(동기 throw)·일정 조회가 실패해도 마감일 없음과 알림은 보인다', async () => {
    const undated = [sampleDeadline({ id: 'un-1', undated: true, ymd: '', time: '' })];
    const reminders = [sampleReminder()];

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: () => {
        throw new Error('sync overdue error');
      },
      getSchedule: async () => Promise.reject(new Error('schedule failed')),
      getUndated: async () => undated,
      getScheduleReminders: async () => reminders,
    };

    const result = await fetchScheduleData(source);
    expect(result.overdue).toEqual({ items: [], total: 0 });
    expect(result.items).toEqual([]);
    expect(result.undated).toEqual(undated);
    expect(result.reminders).toEqual(reminders);
  });

  it('처음 읽는 중에는 data가 null이고, reload 중에는 이전 목록을 유지한다', async () => {
    const first = deferred<DeadlineItem[]>();
    const second = deferred<DeadlineItem[]>();
    let call = 0;

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: async () => ({ items: [], total: 0 }),
      getSchedule: () => {
        call += 1;
        return call === 1 ? first.promise : second.promise;
      },
      getUndated: async () => [],
      getScheduleReminders: async () => [],
    };

    const states: ScheduleState[] = [];
    const ctrl = createScheduleController(source, (next) => states.push(next));

    // 초기 상태: loading, data null (빈 화면을 그리지 않음)
    expect(ctrl.getState()).toEqual({ status: 'loading', data: null, refreshing: false });

    const p1 = ctrl.load();
    // 첫 읽기 진행 중: 여전히 loading(data null)
    expect(ctrl.getState()).toEqual({ status: 'loading', data: null, refreshing: false });

    const firstItems = [sampleDeadline({ id: 'first-1', title: '첫 번째 과제' })];
    first.resolve(firstItems);
    await p1;

    expect(ctrl.getState().status).toBe('ready');
    expect(ctrl.getState().refreshing).toBe(false);
    expect(ctrl.getState().data?.items).toEqual(firstItems);

    // reload 시작: 이전 목록을 유지한 채 refreshing=true
    const p2 = ctrl.load();
    expect(ctrl.getState().status).toBe('ready');
    expect(ctrl.getState().refreshing).toBe(true);
    expect(ctrl.getState().data?.items).toEqual(firstItems);

    const secondItems = [sampleDeadline({ id: 'second-1', title: '새로 읽은 과제' })];
    second.resolve(secondItems);
    await p2;

    expect(ctrl.getState().status).toBe('ready');
    expect(ctrl.getState().refreshing).toBe(false);
    expect(ctrl.getState().data?.items).toEqual(secondItems);
    expect(states.map((s) => [s.status, s.refreshing, s.data?.items[0]?.id ?? null])).toEqual([
      ['ready', false, 'first-1'],
      ['ready', true, 'first-1'],
      ['ready', false, 'second-1'],
    ]);
  });

  it('겹친 reload에서 늦게 끝난 이전 응답과 dispose 뒤 응답은 버린다', async () => {
    const req1 = deferred<DeadlineItem[]>();
    const req2 = deferred<DeadlineItem[]>();
    let n = 0;

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: async () => ({ items: [], total: 0 }),
      getSchedule: () => (++n === 1 ? req1.promise : req2.promise),
      getUndated: async () => [],
      getScheduleReminders: async () => [],
    };

    const states: ScheduleState[] = [];
    const ctrl = createScheduleController(source, (next) => states.push(next));

    const p1 = ctrl.load();
    const p2 = ctrl.load();

    // 두 번째 요청이 먼저 완료됨
    req2.resolve([sampleDeadline({ id: 'newer' })]);
    await p2;
    expect(ctrl.getState().data?.items[0]?.id).toBe('newer');

    // 첫 번째 요청이 뒤늦게 완료되어도 덮어쓰지 않음
    req1.resolve([sampleDeadline({ id: 'stale' })]);
    await p1;
    expect(ctrl.getState().data?.items[0]?.id).toBe('newer');
    expect(states).toHaveLength(1);

    // dispose 뒤에는 상태 변경 없음
    ctrl.dispose();
    const req3 = deferred<DeadlineItem[]>();
    source.getSchedule = () => req3.promise;
    const p3 = ctrl.load();
    req3.resolve([sampleDeadline({ id: 'after-dispose' })]);
    await p3;
    expect(states).toHaveLength(1);
  });
});

describe('행 상세 경로(AC12)와 QA 픽스처 연계(AC13)', () => {
  it('마감 행은 /deadline/<id>, 알림 행은 /deadline/reminder:<YYYY-MM-DD>:<routineId>로 이동한다', async () => {
    const provider = createQaWeekProvider('proto');
    const fetched = await fetchScheduleData(provider);
    const model = buildSchedule({ ...fetched, filter: 'all' });

    const byKey = new Map(
      [...model.sections.flatMap((s) => s.rows), ...model.ended.rows].map((r) => [r.key, r]),
    );

    // 과제 행
    const hw3 = byKey.get('deadline:qa-wk-overdue-hw3');
    expect(hw3?.detailId).toBe('qa-wk-overdue-hw3');
    expect(scheduleDetailHref(hw3!)).toBe('/deadline/qa-wk-overdue-hw3');

    // 오늘 반복 알림 행
    const todayRem = [...byKey.values()].find(
      (r) => r.kind === 'reminder' && r.right.l1 === '09:00' && r.right.l2 === '알림 지남',
    );
    expect(todayRem?.detailId).toBe('reminder:2026-12-07:qa-wk-rem-weekly');
    expect(scheduleDetailHref(todayRem!)).toBe('/deadline/reminder:2026-12-07:qa-wk-rem-weekly');

    // 이번 주 1회 알림 행
    const bookRem = [...byKey.values()].find((r) => r.title === '도서관 책 반납');
    expect(bookRem?.detailId).toBe('reminder:2026-12-09:qa-wk-rem-book');
    expect(scheduleDetailHref(bookRem!)).toBe('/deadline/reminder:2026-12-09:qa-wk-rem-book');

    // 끝난 것의 지난 반복 알림 행
    const endedRem = model.ended.rows.find((r) => r.kind === 'reminder');
    expect(endedRem?.detailId).toBe('reminder:2026-11-30:qa-wk-rem-weekly');
    expect(scheduleDetailHref(endedRem!)).toBe('/deadline/reminder:2026-11-30:qa-wk-rem-weekly');

    // 순수 helper 직접 검증
    expect(scheduleDetailId(sampleDeadline({ id: 'abc' }))).toBe('abc');
    expect(scheduleDetailId(sampleReminder({ ymd: '2026-12-09', routineId: 'rt-9' }))).toBe(
      'reminder:2026-12-09:rt-9',
    );
  });

  it('정리 제목 없는 데이터(noSummary)와 빈 데이터(empty)·거르기 분기가 깨지지 않는다', async () => {
    const noSumData = await fetchScheduleData(createQaWeekProvider('noSummary'));
    const noSumModel = buildSchedule({ ...noSumData, filter: 'all' });
    expect(noSumModel.empty.show).toBe(false);
    // 정리 제목이 없으므로 원제가 그대로 제목에 오고 세 번째 자리 원제 중복은 없다
    const capstone = noSumModel.sections
      .find((s) => s.key === 'next')
      ?.rows.find((r) => r.id === 'qa-wk-next-capstone');
    expect(capstone?.title).toBe('Tech AI - Capstone Group Project');
    expect(capstone?.subParts.tail).toBeUndefined();

    // 마감일 없음 데이터가 없으면 묶음 머리도 없다
    const withoutUndated = buildSchedule({ ...noSumData, undated: [], filter: 'all' });
    expect(withoutUndated.sections.some((s) => s.key === 'undated')).toBe(false);

    // 빈 데이터: 전체는 showAllButton=false, 거르기는 showAllButton=true
    const emptyData = await fetchScheduleData(createQaWeekProvider('empty'));
    const emptyAll = buildSchedule({ ...emptyData, filter: 'all' });
    expect(emptyAll.empty.show).toBe(true);
    expect(emptyAll.empty.showAllButton).toBe(false);
    for (const filter of ['assignment', 'discussion', 'event', 'reminder'] as ScheduleFilter[]) {
      const emptyFiltered = buildSchedule({ ...emptyData, filter });
      expect(emptyFiltered.empty.show).toBe(true);
      expect(emptyFiltered.empty.showAllButton).toBe(true);
    }
  });
});

describe('확정 시안 값 표 고정(AC14·AC15)', () => {
  it('화면·머리·행 추가·딱지·묶음·끝난 것·칩·빈 화면·바닥글 토큰이 시안 값과 정확히 같다', () => {
    expect(SCREEN_TOKENS).toEqual({ padTop: 6, bottomExtra: 32 });
    expect(HEADER_TOKENS).toEqual({
      padH: 20,
      summaryTop: 2,
      summarySize: 15,
      summaryLeading: 20,
      summaryEmphasisWeight: '600',
    });
    expect(ROW_STYLE_TOKENS).toEqual({
      sepHeight: 1,
      titleMaxLines: 2,
      subMaxLines: 1,
      subTop: 2,
      subWeight: '400',
      kindWordWeight: '600',
      l1Weight: '600',
      l1MutedWeight: '500',
      l2Weight: '400',
      l2DoneWeight: '600',
      pastTileOpacity: 0.55,
    });
    expect(OVERDUE_TAG_TOKENS).toEqual({
      height: 24,
      padH: 7,
      radius: 7,
      fontSize: 14,
      fontWeight: '600',
      fg: '#FFFFFF',
    });
    expect(SECTION_TOKENS).toEqual({
      padTop: 22,
      padH: 20,
      padBottom: 6,
      gap: 8,
      titleSize: 17,
      titleWeight: '700',
      titleLeading: 22,
      subSize: 15,
      subLeading: 20,
    });
    expect(ENDED_TOKENS).toEqual({
      marginTop: 8,
      minHeight: 48,
      padH: 20,
      labelSize: 15,
      labelWeight: '600',
      labelLeading: 20,
      chevronSize: 18,
      chevronClosedDeg: '90deg',
      chevronOpenDeg: '270deg',
    });
    expect(CHIP_TOKENS).toEqual({
      padTop: 16,
      padH: 20,
      padBottom: 6,
      gap: 8,
      height: 34,
      padLeft: 10,
      padRight: 12,
      allPadH: 13,
      radius: 999,
      fontSize: 14,
      fontWeight: '600',
      iconSize: 15,
      iconStroke: 2.2,
      iconGap: 5,
      hitSlopV: 5,
      hitSlopH: 2,
    });
    // 칩 높이 34 + 위아래 hitSlop 5×2 = 최소 터치 44
    expect(CHIP_TOKENS.height + CHIP_TOKENS.hitSlopV * 2).toBe(44);
    expect(ROW_TOKENS.sepLeft).toBe(ROW_TOKENS.padH + TILE.size + ROW_TOKENS.gap);

    expect(EMPTY_TOKENS).toEqual({
      padTop: 46,
      padH: 28,
      padBottom: 24,
      iconBox: 56,
      iconRadius: 16,
      iconSize: 28,
      iconStroke: 2.2,
      titleTop: 14,
      titleSize: 19,
      titleWeight: '700',
      titleLeading: 26,
      bodyTop: 6,
      bodySize: 15,
      bodyLeading: 22,
      bodyMaxW: 290,
      buttonTop: 18,
      buttonHeight: 44,
      buttonPadH: 20,
      buttonTextSize: 15,
      buttonTextWeight: '600',
    });
    expect(FOOTER_TOKENS).toEqual({
      padTop: 18,
      padH: 20,
      fontSize: 14,
      leading: 20,
    });
  });
});

describe('화면 조립·토큰 사용 규약(AC1·AC3~AC12·AC14)', () => {
  it('WeekScreen은 흰 바탕 한 목록이고 이전 분할 칸·바깥 카드·알림 루틴 직행을 쓰지 않는다', () => {
    const src = read('./WeekScreen.tsx');
    expect(src).toContain('backgroundColor: colors.bg');
    expect(src).toContain('<TopScrim tone="bg" />');
    expect(src).toContain('contentInsetAdjustmentBehavior="automatic"');
    expect(src).toContain('TAB_TITLE_VARIANT');
    expect(src).toContain('TAB_BAR_CLEARANCE + SCREEN_TOKENS.bottomExtra');
    expect(src).toContain('HEADER_TOKENS');
    expect(src).toContain('FOOTER_TOKENS');
    expect(src).toContain('SCHEDULE_COLORS[scheme]');
    expect(src).toContain('useSchedule()');
    expect(src).toContain('useSyncLabel()');
    expect(src).toContain('buildSchedule(');
    expect(src).toContain('router.push(scheduleDetailHref(row))');
    expect(src).toContain('<KindChips');
    expect(src).toContain('<ScheduleSection');
    expect(src).toContain('<EndedSection');
    expect(src).toContain('<ScheduleEmpty');

    // 제거된 옛 요소가 남아 있지 않음
    expect(src).not.toContain('colors.grouped');
    expect(src).not.toContain('borderRadius: 26');
    expect(src).not.toContain('<Card');
    expect(src).not.toContain('<Segment');
    expect(src).not.toContain('DeadlineRow');
    expect(src).not.toContain('ReminderRow');
    expect(src).not.toContain('NextWeek');
    expect(src).not.toContain('WeekEmpty');
    expect(src).not.toContain('/settings/routines');
  });

  it('기존 DeadlineRow·ReminderRow·NextWeek·WeekEmpty 파일은 지우지 않는다(AC1)', () => {
    for (const f of [
      './DeadlineRow.tsx',
      './ReminderRow.tsx',
      './NextWeek.tsx',
      './WeekEmpty.tsx',
    ]) {
      expect(existsSync(at(f)), f).toBe(true);
    }
  });

  it('ScheduleRow는 ROW_TOKENS·ROW_STYLE_TOKENS·OVERDUE_TAG_TOKENS·KindTile을 쓰고 종류 색을 글자·버튼에 쓰지 않는다', () => {
    const src = read('./ScheduleSection.tsx');
    expect(src).toContain('<KindTile kind={row.kind} done={row.done} />');
    expect(src).toContain('ROW_TOKENS.minHeight');
    expect(src).toContain('ROW_TOKENS.padV');
    expect(src).toContain('ROW_TOKENS.padH');
    expect(src).toContain('ROW_TOKENS.gap');
    expect(src).toContain('ROW_TOKENS.sepLeft');
    expect(src).toContain('ROW_TOKENS.titleSize');
    expect(src).toContain('ROW_TOKENS.titleWeight');
    expect(src).toContain('ROW_TOKENS.titleLeading');
    expect(src).toContain('ROW_TOKENS.subSize');
    expect(src).toContain('ROW_TOKENS.subLeading');
    expect(src).toContain('ROW_TOKENS.rightMinW');
    expect(src).toContain('ROW_TOKENS.rightGap');
    expect(src).toContain('ROW_TOKENS.l1Size');
    expect(src).toContain('ROW_TOKENS.l1Leading');
    expect(src).toContain('ROW_TOKENS.l2Size');
    expect(src).toContain('ROW_TOKENS.l2Leading');
    expect(src).toContain('ROW_STYLE_TOKENS.sepHeight');
    expect(src).toContain('ROW_STYLE_TOKENS.pastTileOpacity');
    expect(src).toContain('ROW_STYLE_TOKENS.l1MutedWeight');
    expect(src).toContain('ROW_STYLE_TOKENS.l2DoneWeight');
    expect(src).toContain('OVERDUE_TAG_TOKENS.height');
    expect(src).toContain('OVERDUE_TAG_TOKENS.padH');
    expect(src).toContain('OVERDUE_TAG_TOKENS.radius');
    expect(src).toContain('OVERDUE_TAG_TOKENS.fg');
    expect(src).toContain('pressed ? colors.fill : colors.bg');
    expect(src).toContain('accessibilityLabel={row.a11yLabel}');
    expect(src).toContain('tabular');
    // AC10: 행 글자·버튼에 KIND_COLORS를 직접 쓰지 않음
    expect(src).not.toContain('KIND_COLORS');
  });

  it('ScheduleSection·EndedSection은 SECTION_TOKENS·ENDED_TOKENS와 접힘 접근성 상태를 쓴다', () => {
    const src = read('./ScheduleSection.tsx');
    expect(src).toContain('SECTION_TOKENS.padTop');
    expect(src).toContain('SECTION_TOKENS.padH');
    expect(src).toContain('SECTION_TOKENS.padBottom');
    expect(src).toContain('SECTION_TOKENS.gap');
    expect(src).toContain('SECTION_TOKENS.titleSize');
    expect(src).toContain('SECTION_TOKENS.titleWeight');
    expect(src).toContain('SECTION_TOKENS.titleLeading');
    expect(src).toContain('SECTION_TOKENS.subSize');
    expect(src).toContain('SECTION_TOKENS.subLeading');
    expect(src).toContain("section.tone === 'warn' ? scheduleColors.overdue : colors.fg");
    expect(src).toContain('if (section.rows.length === 0) return null');
    expect(src).toContain('if (ended.count === 0) return null');
    expect(src).toContain('ENDED_TOKENS.minHeight');
    expect(src).toContain('ENDED_TOKENS.padH');
    expect(src).toContain('ENDED_TOKENS.labelSize');
    expect(src).toContain('ENDED_TOKENS.labelWeight');
    expect(src).toContain('ENDED_TOKENS.chevronSize');
    expect(src).toContain('ENDED_TOKENS.chevronOpenDeg');
    expect(src).toContain('ENDED_TOKENS.chevronClosedDeg');
    expect(src).toContain('accessibilityState={{ expanded }}');
  });

  it('KindChips는 5개 칩(전체·과제·토론·일정·알림), CHIP_TOKENS, 가로 스크롤, 선택 접근성 상태를 쓴다', () => {
    const src = read('./KindChips.tsx');
    for (const [k, l] of [
      ['all', '전체'],
      ['assignment', '과제'],
      ['discussion', '토론'],
      ['event', '일정'],
      ['reminder', '알림'],
    ]) {
      expect(src).toContain(`{ key: '${k}', label: '${l}' }`);
    }
    expect(src).toContain('horizontal');
    expect(src).toContain('accessibilityState={{ selected }}');
    expect(src).toContain('CHIP_TOKENS.padTop');
    expect(src).toContain('CHIP_TOKENS.padH');
    expect(src).toContain('CHIP_TOKENS.padBottom');
    expect(src).toContain('CHIP_TOKENS.gap');
    expect(src).toContain('CHIP_TOKENS.height');
    expect(src).toContain('CHIP_TOKENS.padLeft');
    expect(src).toContain('CHIP_TOKENS.padRight');
    expect(src).toContain('CHIP_TOKENS.allPadH');
    expect(src).toContain('CHIP_TOKENS.radius');
    expect(src).toContain('CHIP_TOKENS.iconSize');
    expect(src).toContain('CHIP_TOKENS.iconStroke');
    expect(src).toContain('CHIP_TOKENS.iconGap');
    expect(src).toContain('CHIP_TOKENS.hitSlopV');
    expect(src).toContain('CHIP_TOKENS.hitSlopH');
    expect(src).toContain('scheduleColors.chipSelectedBg');
    expect(src).toContain('scheduleColors.chipSelectedFg');
    expect(src).toContain('KIND_COLORS[scheme][chip.key].fg');
    expect(src).toContain('KIND_ICON[chip.key]');
  });

  it('ScheduleEmpty는 EMPTY_TOKENS와 공용 Button secondary(전체 보기)를 쓰고 empty.show가 거짓이면 그리지 않는다', () => {
    const src = read('./ScheduleEmpty.tsx');
    expect(src).toContain('if (!empty.show) return null');
    expect(src).toContain('EMPTY_TOKENS.padTop');
    expect(src).toContain('EMPTY_TOKENS.padH');
    expect(src).toContain('EMPTY_TOKENS.iconBox');
    expect(src).toContain('EMPTY_TOKENS.iconRadius');
    expect(src).toContain('EMPTY_TOKENS.iconSize');
    expect(src).toContain('EMPTY_TOKENS.iconStroke');
    expect(src).toContain('EMPTY_TOKENS.titleSize');
    expect(src).toContain('EMPTY_TOKENS.titleWeight');
    expect(src).toContain('EMPTY_TOKENS.titleLeading');
    expect(src).toContain('EMPTY_TOKENS.bodySize');
    expect(src).toContain('EMPTY_TOKENS.bodyLeading');
    expect(src).toContain('EMPTY_TOKENS.bodyMaxW');
    expect(src).toContain('EMPTY_TOKENS.buttonHeight');
    expect(src).toContain('EMPTY_TOKENS.buttonPadH');
    expect(src).toContain('EMPTY_TOKENS.buttonTextSize');
    expect(src).toContain('EMPTY_TOKENS.buttonTextWeight');
    expect(src).toContain('name="check"');
    expect(src).toContain('<Button');
    expect(src).toContain('variant="secondary"');
    expect(src).toContain('title="전체 보기"');
  });
});

describe('D-526 ViewSwitch 선택·접근성·유리 캡슐 규약(AC2·AC5·AC6)', () => {
  it('viewSwitchTabs가 선택 상태·색 토큰·탭 접근성 라벨을 정확히 계산한다', () => {
    expect(VIEW_SWITCH_OPTIONS).toEqual([
      { key: 'list', label: '목록으로 보기', icon: 'list' },
      { key: 'calendar', label: '달력으로 보기', icon: 'calendar-days' },
    ]);

    expect(viewSwitchTabs('list')).toEqual([
      {
        key: 'list',
        icon: 'list',
        selected: true,
        accessibilityRole: 'tab',
        accessibilityLabel: '목록으로 보기',
        accessibilityState: { selected: true },
        bgToken: 'fg',
        iconColorToken: 'bg',
      },
      {
        key: 'calendar',
        icon: 'calendar-days',
        selected: false,
        accessibilityRole: 'tab',
        accessibilityLabel: '달력으로 보기',
        accessibilityState: { selected: false },
        bgToken: 'transparent',
        iconColorToken: 'fg2',
      },
    ]);

    expect(viewSwitchTabs('calendar')).toEqual([
      {
        key: 'list',
        icon: 'list',
        selected: false,
        accessibilityRole: 'tab',
        accessibilityLabel: '목록으로 보기',
        accessibilityState: { selected: false },
        bgToken: 'transparent',
        iconColorToken: 'fg2',
      },
      {
        key: 'calendar',
        icon: 'calendar-days',
        selected: true,
        accessibilityRole: 'tab',
        accessibilityLabel: '달력으로 보기',
        accessibilityState: { selected: true },
        bgToken: 'fg',
        iconColorToken: 'bg',
      },
    ]);
  });

  it('VIEW_SWITCH_TOKENS·CALENDAR_VIEW_TOKENS 값이 시안 값 표와 일치하고 터치 영역이 44 이상이다', () => {
    expect(VIEW_SWITCH_TOKENS).toEqual({
      rightOffset: 16,
      height: 40,
      radius: 999,
      padding: 3,
      buttonWidth: 46,
      buttonHeight: 34,
      buttonRadius: 999,
      iconSize: 20,
      iconStroke: 2,
      hitSlopV: 5,
    });
    expect(VIEW_SWITCH_TOKENS.buttonHeight + VIEW_SWITCH_TOKENS.padding * 2).toBe(
      VIEW_SWITCH_TOKENS.height,
    );
    expect(VIEW_SWITCH_TOKENS.buttonWidth).toBeGreaterThanOrEqual(44);
    expect(
      VIEW_SWITCH_TOKENS.buttonHeight + VIEW_SWITCH_TOKENS.hitSlopV * 2,
    ).toBeGreaterThanOrEqual(44);

    expect(CALENDAR_VIEW_TOKENS).toEqual({
      monthHeaderPadTop: 12,
      monthHeaderPadRight: 8,
      monthHeaderPadBottom: 4,
      navIconSize: 20,
      weekdayPadV: 4,
      cellPressRadius: 10,
      dayHeaderTop: 16,
      dayEmptySize: 15,
      dayEmptyLeading: 20,
      dayEmptyPadH: 20,
      dayEmptyPadV: 12,
      undatedPadV: 10,
    });
  });

  it('ViewSwitch.tsx는 기존 Glass 1겹(유리 위에 유리 없음)·tablist·토큰·목록/달력 아이콘을 쓴다', () => {
    const src = read('./ViewSwitch.tsx');
    expect(src).toContain("from '../../components/glass'");
    expect(src.match(/<Glass\b/g)?.length).toBe(1);
    expect(src).toContain('accessibilityRole="tablist"');
    expect(src).toContain('viewSwitchTabs(value)');
    expect(src).toContain('VIEW_SWITCH_TOKENS.height');
    expect(src).toContain('VIEW_SWITCH_TOKENS.radius');
    expect(src).toContain('VIEW_SWITCH_TOKENS.padding');
    expect(src).toContain('VIEW_SWITCH_TOKENS.buttonWidth');
    expect(src).toContain('VIEW_SWITCH_TOKENS.buttonHeight');
    expect(src).toContain('VIEW_SWITCH_TOKENS.buttonRadius');
    expect(src).toContain('VIEW_SWITCH_TOKENS.iconSize');
    expect(src).toContain('VIEW_SWITCH_TOKENS.hitSlopV');
    expect(src).toContain("'calendar-days'");
    expect(src).not.toContain("overflow: 'hidden'");
  });
});

describe('D-526 달력 범위 읽기·중복 방지·날짜 선택·거르기 유지(AC3·AC4·AC5)', () => {
  it('isRangeCovered·mergeRanges가 겹치거나 인접한 날짜 구간을 합치고 포함 여부를 판정한다', () => {
    let covered = mergeRanges([], { fromYmd: '2026-11-30', toYmd: '2026-12-20' });
    expect(isRangeCovered(covered, { fromYmd: '2026-12-01', toYmd: '2026-12-15' })).toBe(true);
    expect(isRangeCovered(covered, { fromYmd: '2026-11-30', toYmd: '2027-01-03' })).toBe(false);

    covered = mergeRanges(covered, { fromYmd: '2026-11-30', toYmd: '2027-01-03' });
    expect(covered).toEqual([{ fromYmd: '2026-11-30', toYmd: '2027-01-03' }]);

    // 다음 달(2027-01) 병합
    covered = mergeRanges(covered, { fromYmd: '2026-12-28', toYmd: '2027-01-31' });
    expect(covered).toEqual([{ fromYmd: '2026-11-30', toYmd: '2027-01-31' }]);

    // 바로 이어지는 2027-02 병합
    covered = mergeRanges(covered, { fromYmd: '2027-02-01', toYmd: '2027-02-28' });
    expect(covered).toEqual([{ fromYmd: '2026-11-30', toYmd: '2027-02-28' }]);
    expect(isRangeCovered(covered, { fromYmd: '2026-12-28', toYmd: '2027-01-31' })).toBe(true);
  });

  it('달 이동이 올바른 월 격자 범위로 getSchedule·getScheduleReminders를 부르고 같은 범위는 두 번 읽지 않는다', async () => {
    const scheduleCalls: [string, string][] = [];
    const reminderCalls: [string, string][] = [];

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: vi.fn(async () => ({ items: [], total: 0 })),
      getSchedule: vi.fn(async (fromYmd: string, toYmd: string) => {
        scheduleCalls.push([fromYmd, toYmd]);
        if (fromYmd === '2026-12-28') {
          return [sampleDeadline({ id: 'jan-1', title: '1월 과제', ymd: '2027-01-10' })];
        }
        if (fromYmd === '2026-10-26') {
          return [sampleDeadline({ id: 'nov-1', title: '11월 과제', ymd: '2026-11-13' })];
        }
        return [sampleDeadline({ id: 'dec-1', title: '12월 과제', ymd: '2026-12-22' })];
      }),
      getUndated: vi.fn(async () => []),
      getScheduleReminders: vi.fn(async (fromYmd: string, toYmd: string) => {
        reminderCalls.push([fromYmd, toYmd]);
        if (fromYmd === '2026-12-28') {
          return [
            sampleReminder({
              id: 'rem-jan',
              title: '1월 알림',
              ymd: '2027-01-12',
              at: '2027-01-12T18:00:00+09:00',
            }),
          ];
        }
        return [sampleReminder({ id: 'rem-dec', ymd: '2026-12-09' })];
      }),
    };

    const ctrl = createScheduleController(source, () => {});
    // 1. 초기 목록 읽기: 2026-11-30 ~ 2026-12-20
    await ctrl.load();
    expect(scheduleCalls).toEqual([['2026-11-30', '2026-12-20']]);
    expect(reminderCalls).toEqual([['2026-11-30', '2026-12-20']]);

    // 2. 달력 열기(2026-12): 2026-11-30 ~ 2027-01-03 읽기
    const dec = monthRange('2026-12');
    await ctrl.loadRange({ fromYmd: dec.from, toYmd: dec.to });
    expect(scheduleCalls).toEqual([
      ['2026-11-30', '2026-12-20'],
      ['2026-11-30', '2027-01-03'],
    ]);
    expect(reminderCalls).toEqual([
      ['2026-11-30', '2026-12-20'],
      ['2026-11-30', '2027-01-03'],
    ]);

    // 3. 같은 2026-12 범위 다시 요청 → 읽지 않음
    await ctrl.loadRange({ fromYmd: dec.from, toYmd: dec.to });
    expect(scheduleCalls).toHaveLength(2);
    expect(reminderCalls).toHaveLength(2);

    // 4. 다음 달(2027-01) 이동 → 2026-12-28 ~ 2027-01-31 읽기 + 기존 데이터에 병합
    const janYm = shiftMonth('2026-12', 1);
    expect(janYm).toBe('2027-01');
    const jan = monthRange(janYm);
    await ctrl.loadRange({ fromYmd: jan.from, toYmd: jan.to });
    expect(scheduleCalls).toEqual([
      ['2026-11-30', '2026-12-20'],
      ['2026-11-30', '2027-01-03'],
      ['2026-12-28', '2027-01-31'],
    ]);
    expect(ctrl.getState().data?.items.map((x) => x.id)).toEqual(['dec-1', 'jan-1']);
    expect(ctrl.getState().data?.reminders.map((x) => x.id)).toEqual(['rem-dec', 'rem-jan']);

    // 5. 다시 2026-12로 돌아와도 이미 읽은 범위라 추가 호출 0
    await ctrl.loadRange({ fromYmd: dec.from, toYmd: dec.to });
    expect(scheduleCalls).toHaveLength(3);
    expect(reminderCalls).toHaveLength(3);

    // 6. 이전 달(2026-11) 이동 → 2026-10-26 ~ 2026-12-06 읽기
    const novYm = shiftMonth('2026-12', -1);
    const nov = monthRange(novYm);
    await ctrl.loadRange({ fromYmd: nov.from, toYmd: nov.to });
    expect(scheduleCalls).toHaveLength(4);
    expect(scheduleCalls[3]).toEqual(['2026-10-26', '2026-12-06']);
    expect(ctrl.getState().data?.items.map((x) => x.id)).toEqual(['dec-1', 'jan-1', 'nov-1']);

    // 7. 이미 읽은 세 달 모두 다시 요청해도 추가 호출 0
    await ctrl.loadRange({ fromYmd: nov.from, toYmd: nov.to });
    await ctrl.loadRange({ fromYmd: dec.from, toYmd: dec.to });
    await ctrl.loadRange({ fromYmd: jan.from, toYmd: jan.to });
    expect(scheduleCalls).toHaveLength(4);
    expect(reminderCalls).toHaveLength(4);
  });

  it('같은 미조회 범위를 동시에 두 번 부르면 한 번만 읽는다', async () => {
    const pending = deferred<DeadlineItem[]>();
    const getSchedule = vi.fn(() => pending.promise);
    const getScheduleReminders = vi.fn(async () => [] as WeekReminder[]);

    const source: ScheduleDataSource = {
      now: () => NOW_MON,
      getOverdue: async () => ({ items: [], total: 0 }),
      getSchedule,
      getUndated: async () => [],
      getScheduleReminders,
    };

    const ctrl = createScheduleController(source, () => {});
    const pInit = ctrl.load();
    pending.resolve([]);
    await pInit;
    expect(getSchedule).toHaveBeenCalledTimes(1);

    const req2 = deferred<DeadlineItem[]>();
    getSchedule.mockImplementation(() => req2.promise);

    const jan = monthRange('2027-01');
    const a = ctrl.loadRange({ fromYmd: jan.from, toYmd: jan.to });
    const b = ctrl.loadRange({ fromYmd: jan.from, toYmd: jan.to });
    expect(a).toBe(b);

    req2.resolve([sampleDeadline({ id: 'jan-only', ymd: '2027-01-15' })]);
    await Promise.all([a, b]);
    expect(getSchedule).toHaveBeenCalledTimes(2);
    expect(getScheduleReminders).toHaveBeenCalledTimes(2);
    expect(ctrl.getState().data?.items.map((x) => x.id)).toEqual(['jan-only']);
  });

  it('달 이동 뒤 기본 고른 날은 이번 달이면 오늘, 다른 달이면 그 달 1일이다', () => {
    expect(defaultSelectedYmdForMonth('2026-12', NOW_MON)).toBe('2026-12-07');
    expect(defaultSelectedYmdForMonth('2027-01', NOW_MON)).toBe('2027-01-01');
    expect(defaultSelectedYmdForMonth('2026-11', NOW_MON)).toBe('2026-11-01');
  });

  it('가짜 데이터 층(proto)에서 날짜 선택 → 고른 날 행과 전환 시 거르기 상태 유지를 검증한다', async () => {
    const provider = createQaWeekProvider('proto');
    const ctrl = createScheduleController(provider, () => {});
    await ctrl.load();

    const dec = monthRange('2026-12');
    await ctrl.loadRange({ fromYmd: dec.from, toYmd: dec.to });
    const nov = monthRange('2026-11');
    await ctrl.loadRange({ fromYmd: nov.from, toYmd: nov.to });

    const data = ctrl.getState().data!;
    const entries = [...data.overdue.items, ...data.items, ...data.reminders];

    // 12/7 선택: 반복 알림(09:00 알림 지남) + 토론(23:59 마감)
    const dec7 = buildCalendar({
      ym: '2026-12',
      selectedYmd: '2026-12-07',
      entries,
      undated: data.undated,
      now: data.now,
      filter: 'all',
    });
    expect(dec7.selected.header).toEqual({ title: '오늘', sub: '12월 7일 월요일' });
    expect(dec7.selected.rows.map((r) => [r.title, r.right.l1, r.detailId])).toEqual([
      ['과제 확인', '09:00', 'reminder:2026-12-07:qa-wk-rem-weekly'],
      ['오피오이드 위기 토론 글 올리기', '23:59', 'qa-wk-today-opioid'],
    ]);
    expect(dec7.undatedNotice).toEqual({
      count: 1,
      text: '마감일 없는 과제 1개는 목록에서 볼 수 있어요',
    });

    // 12/8(빈 날) 선택
    const dec8 = buildCalendar({
      ym: '2026-12',
      selectedYmd: '2026-12-08',
      entries,
      undated: data.undated,
      now: data.now,
      filter: 'all',
    });
    expect(dec8.selected.rows).toEqual([]);
    expect(dec8.selected.empty).toBe('이날은 할 일이 없어요');

    // 11/13 선택: 지난 미제출 과제가 중복 없이 1행으로 나오고 '마감 지남' 딱지가 붙는다
    const nov13 = buildCalendar({
      ym: '2026-11',
      selectedYmd: '2026-11-13',
      entries,
      undated: data.undated,
      now: data.now,
      filter: 'all',
    });
    expect(nov13.selected.rows).toHaveLength(1);
    expect(nov13.selected.rows[0]?.title).toBe('과제 3 풀이 올리기');
    expect(nov13.selected.rows[0]?.right.tag).toBe('마감 지남');

    // 거르기 '과제'를 유지한 채 목록 ↔ 달력 전환해도 같은 거르기·요약 줄을 공유한다
    const sharedFilter: ScheduleFilter = 'assignment';
    const listFiltered = buildSchedule({ ...data, filter: sharedFilter });
    const calFiltered = buildCalendar({
      ym: '2026-12',
      selectedYmd: '2026-12-07',
      entries,
      undated: data.undated,
      now: data.now,
      filter: sharedFilter,
    });
    expect(listFiltered.summaryText).toBe('이번 주 남은 할 일 3개 · 오늘 마감 1개');
    expect(listFiltered.sections.flatMap((s) => s.rows).every((r) => r.kind === 'assignment')).toBe(
      true,
    );
    expect(calFiltered.selected.rows).toEqual([]);
    expect(calFiltered.selected.empty).toBe('이날은 할 일이 없어요');
    expect(calFiltered.cells.find((c) => c.ymd === '2026-12-11')?.dots).toEqual([
      { kind: 'assignment', hollow: false, dim: false },
    ]);
    expect(calFiltered.undatedNotice?.count).toBe(1);
  });

  it('CalendarView.tsx와 WeekScreen.tsx가 값 표 상수·전환·스크롤 자리 보존 규약을 따른다', () => {
    const calSrc = read('./CalendarView.tsx');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.titleSize');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.titleWeight');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.titleLeading');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.navButtonSize');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.todayButtonSize');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.todayButtonWeight');
    expect(calSrc).toContain('CALENDAR_TOKENS.monthHeader.todayButtonPadH');
    expect(calSrc).toContain('CALENDAR_TOKENS.weekday.size');
    expect(calSrc).toContain('CALENDAR_TOKENS.weekday.weight');
    expect(calSrc).toContain('CALENDAR_TOKENS.weekday.leading');
    expect(calSrc).toContain('CALENDAR_TOKENS.grid.padH');
    expect(calSrc).toContain('CALENDAR_TOKENS.grid.columns');
    expect(calSrc).toContain('CALENDAR_TOKENS.cell.height');
    expect(calSrc).toContain('CALENDAR_TOKENS.cell.numCircleSize');
    expect(calSrc).toContain('CALENDAR_TOKENS.cell.numSize');
    expect(calSrc).toContain('CALENDAR_TOKENS.cell.numTabular');
    expect(calSrc).toContain('CALENDAR_TOKENS.dot.size');
    expect(calSrc).toContain('CALENDAR_TOKENS.dot.gap');
    expect(calSrc).toContain('CALENDAR_TOKENS.dot.rowTop');
    expect(calSrc).toContain('CALENDAR_TOKENS.dot.rowHeight');
    expect(calSrc).toContain('CALENDAR_TOKENS.divider.height');
    expect(calSrc).toContain('CALENDAR_TOKENS.divider.marginTop');
    expect(calSrc).toContain('CALENDAR_TOKENS.divider.marginH');
    expect(calSrc).toContain('CALENDAR_VIEW_TOKENS.dayHeaderTop');
    expect(calSrc).toContain('CALENDAR_VIEW_TOKENS.dayEmptySize');
    expect(calSrc).toContain('CALENDAR_VIEW_TOKENS.dayEmptyPadH');
    expect(calSrc).toContain('CALENDAR_VIEW_TOKENS.dayEmptyPadV');
    expect(calSrc).toContain('calendarDotStyle(dot, scheme)');
    expect(calSrc).toContain('<ScheduleRow');
    expect(calSrc).toContain('ENDED_TOKENS.minHeight');
    expect(calSrc).toContain('onPress={onPressUndated}');
    expect(calSrc).toContain('accessibilityState={{ selected: cell.state.isSelected }}');

    // CALENDAR_TOKENS.divider 값이 시안과 일치함도 함께 확인
    expect(CALENDAR_TOKENS.divider).toEqual({
      height: 1,
      color: 'sep',
      marginTop: 10,
      marginH: 20,
    });

    const weekSrc = read('./WeekScreen.tsx');
    expect(weekSrc).toContain("useState<ScheduleViewMode>('list')");
    expect(weekSrc).toContain('<ViewSwitch value={view} onChange={setView} />');
    expect(weekSrc).toContain('VIEW_SWITCH_TOKENS.rightOffset');
    expect(weekSrc).toContain('<CalendarView');
    expect(weekSrc).toContain('buildCalendar(');
    expect(weekSrc).toContain('monthRange(calendarCursor.ym)');
    expect(weekSrc).toContain('loadRange({ fromYmd: range.from, toYmd: range.to })');
    expect(weekSrc).toContain('defaultSelectedYmdForMonth(');
    expect(weekSrc).toContain('todayTarget(');
    expect(weekSrc).toContain('listScrollYRef');
    expect(weekSrc).toContain('scrollTo({ y: targetY, animated: false })');
    expect(weekSrc).toContain("onPressUndated={() => setView('list')}");
  });
});
