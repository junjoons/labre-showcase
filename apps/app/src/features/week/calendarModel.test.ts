import { describe, expect, it } from 'vitest';
import type { DeadlineItem, WeekReminder } from '../../data/types';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import {
  buildCalendar,
  CALENDAR_TOKENS,
  CALENDAR_WEEKDAYS,
  calendarCellVisual,
  calendarDotStyle,
  dayCellA11yLabel,
  dayCellState,
  dayDots,
  dayHeader,
  monthGrid,
  monthRange,
  monthTitle,
  selectDay,
  shiftMonth,
  todayTarget,
  undatedNotice,
} from './calendarModel';
import type { ScheduleEntry } from './scheduleRow';
import { KIND_COLORS } from './scheduleTokens';

// 기준 시각: 2026년 12월 7일 월요일 13:45 서울 (= 04:45Z)
const NOW = new Date('2026-12-07T04:45:00Z');

const deadline = (overrides: Partial<DeadlineItem> = {}): DeadlineItem => ({
  id: 'd-1',
  title: '원래 제목',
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

const reminder = (overrides: Partial<WeekReminder> = {}): WeekReminder => ({
  id: 'r-1',
  routineId: 'routine-1',
  seq: 1,
  title: '알림',
  ymd: '2026-12-07',
  time: '09:00',
  at: '2026-12-07T09:00:00+09:00',
  trigger: 'once',
  past: false,
  ...overrides,
});

/** 12/07 시안 데이터(scheduleModel.test.ts와 같은 항목들, 기준 시각 2026-12-07 월 13:45 서울) */
function designFixture(): { entries: ScheduleEntry[]; undated: DeadlineItem[] } {
  const overdue: DeadlineItem[] = [
    deadline({
      id: 'overdue-hw3',
      title: 'HW3 Solutions',
      summaryTitle: '과제 3 풀이 올리기',
      course: '회로이론',
      ymd: '2026-11-13',
      time: '23:59',
      itemKind: 'assignment',
    }),
  ];

  const items: DeadlineItem[] = [
    // 끝난 것(낸 과제)
    deadline({
      id: 'done-lab14',
      title: 'Week 14 Lab Code',
      summaryTitle: '14주 실습 코드 올리기',
      course: '자료구조',
      ymd: '2026-12-04',
      time: '23:59',
      itemKind: 'assignment',
      submitted: true,
    }),
    // 오늘(토론, 23:59 마감)
    deadline({
      id: 'today-opioid',
      title: 'Opioid Crisis Discussion',
      summaryTitle: '오피오이드 위기 토론 글 올리기',
      course: '현대사회와윤리',
      ymd: '2026-12-07',
      time: '23:59',
      itemKind: 'discussion',
    }),
    // 이번 주(일정: 기말고사)
    deadline({
      id: 'week-exam',
      title: '과목A 기말고사',
      course: '과목A',
      summaryWhere: '제1공학관 301호',
      ymd: '2026-12-10',
      time: '16:00',
      source: '학과',
      itemKind: undefined,
    }),
    // 이번 주(영상 → 과제)
    deadline({
      id: 'week-video',
      title: '15주차 강의 영상',
      summaryTitle: '15주차 강의 영상 끝까지 보기',
      course: '회로이론',
      ymd: '2026-12-11',
      time: '23:59',
      itemKind: 'video',
      minutes: 45,
    }),
    // 다음 주(과제 2개)
    deadline({
      id: 'next-ppt',
      title: 'Tech AI - Capstone Group Project',
      summaryTitle: '팀 발표 PPT와 대본 올리기',
      course: '테크AI캡스톤',
      ymd: '2026-12-14',
      time: '23:59',
      itemKind: 'assignment',
    }),
    deadline({
      id: 'next-report',
      title: 'Final Project Report',
      summaryTitle: '기말 프로젝트 보고서 올리기',
      course: '소프트웨어공학',
      ymd: '2026-12-17',
      time: '23:59',
      itemKind: 'assignment',
    }),
    // 다음 주 이후(달력에만 보임)
    deadline({
      id: 'far-future',
      title: '겨울방학 보고서',
      ymd: '2026-12-22',
      time: '23:59',
      itemKind: 'assignment',
    }),
  ];

  const undated: DeadlineItem[] = [
    deadline({
      id: 'undated-1',
      title: '자율 실습 과제',
      course: '프로그래밍기초',
      ymd: '',
      time: '',
      undated: true,
      itemKind: 'assignment',
    }),
  ];

  const reminders: WeekReminder[] = [
    reminder({
      id: 'rem-ended',
      routineId: 'r-ended',
      seq: 3,
      title: '수강신청 장바구니 확인',
      ymd: '2026-12-06',
      time: '18:00',
      at: '2026-12-06T18:00:00+09:00',
      trigger: 'once',
      past: true,
    }),
    reminder({
      id: 'rem-today',
      routineId: 'r-weekly',
      seq: 1,
      title: '과제 확인',
      ymd: '2026-12-07',
      time: '09:00',
      at: '2026-12-07T09:00:00+09:00',
      trigger: 'recurring',
      past: true,
    }),
    reminder({
      id: 'rem-week',
      routineId: 'r-book',
      seq: 2,
      title: '도서관 책 반납',
      ymd: '2026-12-09',
      time: '18:00',
      at: '2026-12-09T18:00:00+09:00',
      trigger: 'once',
      past: false,
    }),
    reminder({
      id: 'rem-next',
      routineId: 'r-weekly',
      seq: 1,
      title: '과제 확인',
      ymd: '2026-12-14',
      time: '09:00',
      at: '2026-12-14T09:00:00+09:00',
      trigger: 'recurring',
      past: false,
    }),
  ];

  return {
    entries: [...overdue, ...items, ...undated, ...reminders],
    undated,
  };
}

describe('monthGrid · CALENDAR_WEEKDAYS (AC2)', () => {
  it('요일 머리는 월요일 시작 7열(월 화 수 목 금 토 일)이다', () => {
    expect(CALENDAR_WEEKDAYS).toEqual(['월', '화', '수', '목', '금', '토', '일']);
  });

  it('2026년 12월(12월→1월 경계): 11/30(월)~1/3(일) 5주(35칸)를 만든다', () => {
    const grid = monthGrid('2026-12');
    expect(grid).toHaveLength(35);
    expect(grid[0]).toBe('2026-11-30');
    expect(grid[1]).toBe('2026-12-01');
    expect(grid[31]).toBe('2026-12-31');
    expect(grid[32]).toBe('2027-01-01');
    expect(grid[34]).toBe('2027-01-03');
  });

  it('2027년 1월(12월→1월 앞쪽 걸침): 12/28(월)~1/31(일) 5주(35칸)를 만든다', () => {
    const grid = monthGrid('2027-01');
    expect(grid).toHaveLength(35);
    expect(grid[0]).toBe('2026-12-28');
    expect(grid[4]).toBe('2027-01-01');
    expect(grid[34]).toBe('2027-01-31');
  });

  it('1일이 월요일인 달: 2026-06은 6/1부터 시작(5주), 2027-02는 28일 딱 4주(28칸)', () => {
    const jun2026 = monthGrid('2026-06');
    expect(jun2026).toHaveLength(35);
    expect(jun2026[0]).toBe('2026-06-01');
    expect(jun2026[jun2026.length - 1]).toBe('2026-07-05');

    const feb2027 = monthGrid('2027-02');
    expect(feb2027).toHaveLength(28);
    expect(feb2027[0]).toBe('2027-02-01');
    expect(feb2027[27]).toBe('2027-02-28');
  });

  it('1일이 일요일인 달: 2026-11은 앞 달 월요일 10/26부터 6주(42칸), 2026-02는 1/26~3/1(5주)', () => {
    const nov2026 = monthGrid('2026-11');
    expect(nov2026).toHaveLength(42);
    expect(nov2026[0]).toBe('2026-10-26');
    expect(nov2026[6]).toBe('2026-11-01');
    expect(nov2026[35]).toBe('2026-11-30');
    expect(nov2026[41]).toBe('2026-12-06');

    // 평년 2월(28일), 1일이 일요일
    const feb2026 = monthGrid('2026-02');
    expect(feb2026).toHaveLength(35);
    expect(feb2026[0]).toBe('2026-01-26');
    expect(feb2026[6]).toBe('2026-02-01');
    expect(feb2026[33]).toBe('2026-02-28');
    expect(feb2026[34]).toBe('2026-03-01');
  });

  it('윤년 2월(29일): 2024-02와 2028-02 모두 2/29를 포함한다', () => {
    const feb2024 = monthGrid('2024-02');
    expect(feb2024).toHaveLength(35);
    expect(feb2024[0]).toBe('2024-01-29');
    expect(feb2024).toContain('2024-02-29');
    expect(feb2024[34]).toBe('2024-03-03');

    const feb2028 = monthGrid('2028-02');
    expect(feb2028).toHaveLength(35);
    expect(feb2028[0]).toBe('2028-01-31');
    expect(feb2028).toContain('2028-02-29');
    expect(feb2028[34]).toBe('2028-03-05');
  });

  it('모든 달 격자는 월요일에 시작해 일요일에 끝나며 4~6주(7의 배수)이고 날짜가 하루씩 이어진다', () => {
    for (const ym of [
      '2024-02',
      '2026-02',
      '2026-06',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]) {
      const grid = monthGrid(ym);
      expect(grid.length % 7).toBe(0);
      expect(grid.length).toBeGreaterThanOrEqual(28);
      expect(grid.length).toBeLessThanOrEqual(42);
      expect(new Date(`${grid[0]}T00:00:00Z`).getUTCDay()).toBe(1);
      expect(new Date(`${grid[grid.length - 1]}T00:00:00Z`).getUTCDay()).toBe(0);
      for (let i = 1; i < grid.length; i++) {
        const prev = Date.parse(`${grid[i - 1]}T00:00:00Z`);
        const curr = Date.parse(`${grid[i]}T00:00:00Z`);
        expect(curr - prev).toBe(86_400_000);
      }
    }
  });
});

describe('dayDots (AC3 · AC7)', () => {
  it('시안 데이터(2026-12-07 13:45 서울): 12/7·12/9·12/10·12/11·11/13·12/4·12/6 점을 정확히 계산한다', () => {
    const { entries } = designFixture();
    const dots = dayDots(entries, 'all', NOW);

    // 12/7: 토론(진함) + 지난 알림(속 빈 흐린 점), 종류 순(과제·토론·일정·알림)
    expect(dots['2026-12-07']).toEqual([
      { kind: 'discussion', hollow: false, dim: false },
      { kind: 'reminder', hollow: true, dim: true },
    ]);
    // 12/9: 남은 알림(속 빈 진한 점)
    expect(dots['2026-12-09']).toEqual([{ kind: 'reminder', hollow: true, dim: false }]);
    // 12/10: 기말고사 일정(진한 점)
    expect(dots['2026-12-10']).toEqual([{ kind: 'event', hollow: false, dim: false }]);
    // 12/11: 출결 영상 → 과제(진한 점)
    expect(dots['2026-12-11']).toEqual([{ kind: 'assignment', hollow: false, dim: false }]);
    // 11/13: 안 낸 지난 과제 → dim이 아니라 진하게(검수 결함 7번)
    expect(dots['2026-11-13']).toEqual([{ kind: 'assignment', hollow: false, dim: false }]);
    // 12/4: 낸 과제 → dim
    expect(dots['2026-12-04']).toEqual([{ kind: 'assignment', hollow: false, dim: true }]);
    // 12/6: 지난 알림 → 속 빈 dim
    expect(dots['2026-12-06']).toEqual([{ kind: 'reminder', hollow: true, dim: true }]);
    // 12/14: 과제 + 알림
    expect(dots['2026-12-14']).toEqual([
      { kind: 'assignment', hollow: false, dim: false },
      { kind: 'reminder', hollow: true, dim: false },
    ]);
    // 마감일 없는 항목은 어느 날에도 점이 없다
    expect(dots['']).toBeUndefined();
    expect(dots['2026-12-08']).toBeUndefined();
  });

  it('거르기 "과제"를 켜면 12/7 점(토론·알림)이 사라지고 과제 점만 남는다', () => {
    const { entries } = designFixture();
    const dots = dayDots(entries, 'assignment', NOW);

    expect(dots['2026-12-07']).toBeUndefined();
    expect(dots['2026-12-09']).toBeUndefined();
    expect(dots['2026-12-10']).toBeUndefined();
    expect(dots['2026-12-11']).toEqual([{ kind: 'assignment', hollow: false, dim: false }]);
    expect(dots['2026-11-13']).toEqual([{ kind: 'assignment', hollow: false, dim: false }]);
    expect(dots['2026-12-04']).toEqual([{ kind: 'assignment', hollow: false, dim: true }]);
  });

  it('한 날에 4종류가 모두 있으면 과제·토론·일정 순으로 최대 3개 점만 남긴다', () => {
    const ymd = '2026-12-15';
    const entries: ScheduleEntry[] = [
      reminder({ id: 'r', ymd, time: '09:00', at: `${ymd}T09:00:00+09:00` }),
      deadline({ id: 'e', ymd, time: '14:00', source: '학과', itemKind: undefined }),
      deadline({ id: 'd', ymd, time: '18:00', itemKind: 'discussion' }),
      deadline({ id: 'a', ymd, time: '23:59', itemKind: 'assignment' }),
    ];
    const dots = dayDots(entries, 'all', NOW);
    expect(dots[ymd]).toEqual([
      { kind: 'assignment', hollow: false, dim: false },
      { kind: 'discussion', hollow: false, dim: false },
      { kind: 'event', hollow: false, dim: false },
    ]);
  });

  it('안 낸 지난 토론도 진하게(dim=false), 지난 시각의 일정·알림과 낸 토론은 흐리게(dim=true)', () => {
    const entries: ScheduleEntry[] = [
      deadline({ id: 'past-disc-open', ymd: '2026-12-02', time: '23:59', itemKind: 'discussion' }),
      deadline({
        id: 'past-disc-done',
        ymd: '2026-12-03',
        time: '23:59',
        itemKind: 'discussion',
        submitted: true,
      }),
      deadline({
        id: 'past-event-today',
        ymd: '2026-12-07',
        time: '10:00',
        source: '학과',
        itemKind: undefined,
      }),
      deadline({
        id: 'past-assign-today-open',
        ymd: '2026-12-07',
        time: '10:00',
        itemKind: 'assignment',
      }),
    ];
    const dots = dayDots(entries, 'all', NOW);
    expect(dots['2026-12-02']).toEqual([{ kind: 'discussion', hollow: false, dim: false }]);
    expect(dots['2026-12-03']).toEqual([{ kind: 'discussion', hollow: false, dim: true }]);
    expect(dots['2026-12-07']).toEqual([
      { kind: 'assignment', hollow: false, dim: false },
      { kind: 'event', hollow: false, dim: true },
    ]);
  });

  it('같은 날 같은 종류가 여럿이면 하나라도 진하면 dim=false, 전부 끝났을 때만 dim=true', () => {
    const entries: ScheduleEntry[] = [
      deadline({ id: 'a-done', ymd: '2026-12-04', time: '12:00', submitted: true }),
      deadline({ id: 'a-open', ymd: '2026-12-04', time: '23:59', submitted: false }),
      reminder({
        id: 'r-past',
        ymd: '2026-12-07',
        time: '09:00',
        at: '2026-12-07T09:00:00+09:00',
      }),
      reminder({
        id: 'r-future',
        ymd: '2026-12-07',
        time: '18:00',
        at: '2026-12-07T18:00:00+09:00',
      }),
    ];
    const dots = dayDots(entries, 'all', NOW);
    expect(dots['2026-12-04']).toEqual([{ kind: 'assignment', hollow: false, dim: false }]);
    expect(dots['2026-12-07']).toEqual([{ kind: 'reminder', hollow: true, dim: false }]);
  });
});

describe('selectDay · dayHeader · dayCellA11yLabel (AC4 · AC7)', () => {
  it('고른 날 머리: 오늘·내일·그 밖 형식을 맞춘다', () => {
    expect(dayHeader('2026-12-07', NOW)).toEqual({ title: '오늘', sub: '12월 7일 월요일' });
    expect(dayHeader('2026-12-08', NOW)).toEqual({ title: '내일', sub: '12월 8일 화요일' });
    expect(dayHeader('2026-12-09', NOW)).toEqual({ title: '12월 9일', sub: '수요일' });
    expect(dayHeader('2026-12-06', NOW)).toEqual({ title: '12월 6일', sub: '일요일' });
  });

  it('시안 데이터에서 12/7·12/9·11/13·12/4 고른 날 행이 scheduleRow(ctx="day") 규칙과 같다', () => {
    const { entries } = designFixture();

    const today = selectDay(entries, '2026-12-07', NOW, 'all');
    expect(today.header).toEqual({ title: '오늘', sub: '12월 7일 월요일' });
    expect(today.empty).toBeUndefined();
    expect(today.rows.map((r) => [r.title, r.right, r.past, r.detailId])).toEqual([
      [
        '과제 확인',
        { l1: '09:00', l2: '알림 지남', tone: 'muted' },
        true,
        'reminder:2026-12-07:r-weekly',
      ],
      [
        '오피오이드 위기 토론 글 올리기',
        { l1: '23:59', l2: '마감', tone: 'urgent' },
        false,
        'today-opioid',
      ],
    ]);

    const dec9 = selectDay(entries, '2026-12-09', NOW, 'all');
    expect(dec9.header).toEqual({ title: '12월 9일', sub: '수요일' });
    expect(dec9.rows.map((r) => [r.title, r.right])).toEqual([
      ['도서관 책 반납', { l1: '수 12/9', l2: '18:00 알림', tone: 'normal' }],
    ]);

    const nov13 = selectDay(entries, '2026-11-13', NOW, 'all');
    expect(nov13.header).toEqual({ title: '11월 13일', sub: '금요일' });
    expect(nov13.rows.map((r) => [r.title, r.right, r.past])).toEqual([
      ['과제 3 풀이 올리기', { l1: '금 11/13', tag: '마감 지남', tone: 'overdue' }, false],
    ]);

    const dec4 = selectDay(entries, '2026-12-04', NOW, 'all');
    expect(dec4.rows.map((r) => [r.title, r.right, r.done])).toEqual([
      ['14주 실습 코드 올리기', { l1: '금 12/4', l2: '냈어요', tone: 'done' }, true],
    ]);
  });

  it('행이 없거나 거르기로 비면 { empty: "이날은 할 일이 없어요" }를 돌려준다', () => {
    const { entries } = designFixture();

    const emptyTomorrow = selectDay(entries, '2026-12-08', NOW, 'all');
    expect(emptyTomorrow.header).toEqual({ title: '내일', sub: '12월 8일 화요일' });
    expect(emptyTomorrow.rows).toEqual([]);
    expect(emptyTomorrow.empty).toBe('이날은 할 일이 없어요');

    const filteredToday = selectDay(entries, '2026-12-07', NOW, 'assignment');
    expect(filteredToday.header).toEqual({ title: '오늘', sub: '12월 7일 월요일' });
    expect(filteredToday.rows).toEqual([]);
    expect(filteredToday.empty).toBe('이날은 할 일이 없어요');
  });

  it('같은 시각이면 과제·토론·일정이 알림보다 먼저 오고 중복 항목은 한 번만 나온다', () => {
    const dup = deadline({ id: 'd-same', ymd: '2026-12-08', time: '18:00' });
    const rem = reminder({
      id: 'r-same',
      ymd: '2026-12-08',
      time: '18:00',
      at: '2026-12-08T18:00:00+09:00',
    });
    const res = selectDay([rem, dup, dup], '2026-12-08', NOW, 'all');
    expect(res.rows.map((r) => `${r.kind}:${r.id}`)).toEqual([
      'assignment:d-same',
      'reminder:r-same',
    ]);
  });

  it('달력 날짜 칸 낭독 글: "12월 7일 월요일, 오늘, 2개" / "없음" 꼴을 만든다', () => {
    expect(dayCellA11yLabel('2026-12-07', NOW, 2)).toBe('12월 7일 월요일, 오늘, 2개');
    expect(dayCellA11yLabel('2026-12-07', NOW, 0)).toBe('12월 7일 월요일, 오늘, 없음');
    expect(dayCellA11yLabel('2026-12-09', NOW, 1)).toBe('12월 9일 수요일, 1개');
    expect(dayCellA11yLabel('2026-12-08', NOW, 0)).toBe('12월 8일 화요일, 없음');
  });
});

describe('월 이동·범위·오늘 이동·마감일 없음 안내 (AC5 · AC7)', () => {
  it('shiftMonth가 이전·다음 달과 연도 경계를 정확히 계산한다', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-12', -1)).toBe('2026-11');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-01', 1)).toBe('2026-02');
    expect(shiftMonth('2026-12', 0)).toBe('2026-12');
  });

  it('monthRange가 앞 달 끝주와 다음 달 첫주를 포함한 from·to를 돌려준다', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-11-30', to: '2027-01-03' });
    expect(monthRange('2026-11')).toEqual({ from: '2026-10-26', to: '2026-12-06' });
    expect(monthRange('2027-02')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  });

  it('monthTitle과 todayTarget이 서울 날짜 기준으로 동작한다(자정 경계 포함)', () => {
    expect(monthTitle('2026-12')).toBe('2026년 12월');
    expect(monthTitle('2027-01')).toBe('2027년 1월');

    expect(todayTarget(NOW)).toEqual({ ym: '2026-12', ymd: '2026-12-07' });
    // 서울 2027-01-01 00:00 = UTC 2026-12-31 15:00
    expect(todayTarget(new Date('2026-12-31T15:00:00Z'))).toEqual({
      ym: '2027-01',
      ymd: '2027-01-01',
    });
  });

  it('마감일 없는 과제 안내 줄: 거르기를 반영하고 0개면 null을 돌려준다', () => {
    const { undated, entries } = designFixture();

    expect(undatedNotice(undated, 'all')).toEqual({
      count: 1,
      text: '마감일 없는 과제 1개는 목록에서 볼 수 있어요',
    });
    expect(undatedNotice(entries, 'all')).toEqual({
      count: 1,
      text: '마감일 없는 과제 1개는 목록에서 볼 수 있어요',
    });
    expect(undatedNotice(undated, 'assignment')).toEqual({
      count: 1,
      text: '마감일 없는 과제 1개는 목록에서 볼 수 있어요',
    });
    expect(undatedNotice(undated, 'discussion')).toBeNull();
    expect(undatedNotice(undated, 'event')).toBeNull();
    expect(undatedNotice(undated, 'reminder')).toBeNull();
    expect(undatedNotice([], 'all')).toBeNull();
  });
});

describe('날짜 칸 상태·치수 상수·점 스타일 고정 (AC6)', () => {
  it('dayCellState가 { isToday, isSelected, isOutsideMonth }를 계산한다', () => {
    expect(dayCellState('2026-12-07', '2026-12', '2026-12-07', NOW)).toEqual({
      isToday: true,
      isSelected: true,
      isOutsideMonth: false,
    });
    expect(dayCellState('2026-12-07', '2026-12', '2026-12-09', NOW)).toEqual({
      isToday: true,
      isSelected: false,
      isOutsideMonth: false,
    });
    expect(dayCellState('2026-12-09', '2026-12', '2026-12-09', NOW)).toEqual({
      isToday: false,
      isSelected: true,
      isOutsideMonth: false,
    });
    expect(dayCellState('2026-11-30', '2026-12', '2026-12-07', NOW)).toEqual({
      isToday: false,
      isSelected: false,
      isOutsideMonth: true,
    });
    expect(dayCellState('2027-01-01', '2026-12', '2026-12-07', NOW)).toEqual({
      isToday: false,
      isSelected: false,
      isOutsideMonth: true,
    });
  });

  it('CALENDAR_TOKENS 상수가 시안 값과 글자·숫자 그대로 일치한다', () => {
    expect(CALENDAR_TOKENS).toEqual({
      monthHeader: {
        titleSize: 19,
        titleWeight: '700',
        titleLeading: 26,
        navButtonSize: 44,
        todayButtonSize: 15,
        todayButtonWeight: '600',
        todayButtonPadH: 12,
      },
      weekday: {
        size: 14,
        weight: '600',
        leading: 20,
        color: 'fg3',
      },
      grid: {
        padH: 12,
        columns: 7,
      },
      cell: {
        height: 52,
        numCircleSize: 32,
        numSize: 16,
        numWeight: '500',
        numTabular: true,
        todayColor: 'accentText',
        todayWeight: '700',
        selectedBg: 'fg',
        selectedFg: 'bg',
        selectedWeight: '700',
        selectedTodayBg: 'accent',
        selectedTodayFg: 'accentFg',
        outsideColor: 'fg3',
        outsideOpacity: 0.6,
      },
      dot: {
        maxCount: 3,
        size: 6,
        gap: 3,
        rowTop: 5,
        rowHeight: 6,
        hollowBorderWidth: 1.5,
        hollowBorderColor: 'fg3',
        dimOpacity: 0.35,
      },
      divider: {
        height: 1,
        color: 'sep',
        marginTop: 10,
        marginH: 20,
      },
    });
  });

  it('calendarCellVisual: 오늘·고른 날·오늘이면서 고른 날·달 밖·보통 칸 색과 굵기를 맞춘다', () => {
    expect(calendarCellVisual({ isToday: true, isSelected: false, isOutsideMonth: false })).toEqual(
      {
        circleBg: null,
        numColor: 'accentText',
        numWeight: '700',
        opacity: 1,
      },
    );
    expect(calendarCellVisual({ isToday: false, isSelected: true, isOutsideMonth: false })).toEqual(
      {
        circleBg: 'fg',
        numColor: 'bg',
        numWeight: '700',
        opacity: 1,
      },
    );
    expect(calendarCellVisual({ isToday: true, isSelected: true, isOutsideMonth: false })).toEqual({
      circleBg: 'accent',
      numColor: 'accentFg',
      numWeight: '700',
      opacity: 1,
    });
    expect(calendarCellVisual({ isToday: false, isSelected: false, isOutsideMonth: true })).toEqual(
      {
        circleBg: null,
        numColor: 'fg3',
        numWeight: '500',
        opacity: 0.6,
      },
    );
    expect(
      calendarCellVisual({ isToday: false, isSelected: false, isOutsideMonth: false }),
    ).toEqual({
      circleBg: null,
      numColor: 'fg',
      numWeight: '500',
      opacity: 1,
    });
  });

  it('calendarDotStyle: scheduleTokens 종류 색, 알림은 속 빈 1.5 fg3 테두리, dim은 투명도 0.35', () => {
    expect(calendarDotStyle({ kind: 'assignment', hollow: false, dim: false }, 'light')).toEqual({
      kind: 'assignment',
      hollow: false,
      dim: false,
      fillColor: KIND_COLORS.light.assignment.fg,
      borderColor: null,
      borderWidth: 0,
      opacity: 1,
    });
    expect(calendarDotStyle({ kind: 'discussion', hollow: false, dim: true }, 'dark')).toEqual({
      kind: 'discussion',
      hollow: false,
      dim: true,
      fillColor: KIND_COLORS.dark.discussion.fg,
      borderColor: null,
      borderWidth: 0,
      opacity: 0.35,
    });
    expect(calendarDotStyle({ kind: 'event', hollow: false, dim: false }, 'light')).toEqual({
      kind: 'event',
      hollow: false,
      dim: false,
      fillColor: KIND_COLORS.light.event.fg,
      borderColor: null,
      borderWidth: 0,
      opacity: 1,
    });
    expect(calendarDotStyle({ kind: 'reminder', hollow: true, dim: false }, 'light')).toEqual({
      kind: 'reminder',
      hollow: true,
      dim: false,
      fillColor: null,
      borderColor: APP_LIGHT.fg3,
      borderWidth: 1.5,
      opacity: 1,
    });
    expect(calendarDotStyle({ kind: 'reminder', hollow: true, dim: true }, 'dark')).toEqual({
      kind: 'reminder',
      hollow: true,
      dim: true,
      fillColor: null,
      borderColor: APP_DARK.fg3,
      borderWidth: 1.5,
      opacity: 0.35,
    });
  });
});

describe('buildCalendar (통합 시안 검증, AC7)', () => {
  it('시안 데이터 2026-12(오늘·선택 12/7)의 격자·칸 상태·점·낭독 글·고른 날·마감일 없음 안내를 묶어 계산한다', () => {
    const { entries, undated } = designFixture();
    const model = buildCalendar({
      ym: '2026-12',
      selectedYmd: '2026-12-07',
      entries,
      undated,
      now: NOW,
      filter: 'all',
    });

    expect(model.title).toBe('2026년 12월');
    expect(model.range).toEqual({ from: '2026-11-30', to: '2027-01-03' });
    expect(model.weekdays).toEqual(CALENDAR_WEEKDAYS);
    expect(model.cells).toHaveLength(35);

    const cellDec7 = model.cells.find((c) => c.ymd === '2026-12-07');
    expect(cellDec7).toEqual({
      ymd: '2026-12-07',
      day: 7,
      state: { isToday: true, isSelected: true, isOutsideMonth: false },
      visual: { circleBg: 'accent', numColor: 'accentFg', numWeight: '700', opacity: 1 },
      dots: [
        { kind: 'discussion', hollow: false, dim: false },
        { kind: 'reminder', hollow: true, dim: true },
      ],
      count: 2,
      a11yLabel: '12월 7일 월요일, 오늘, 2개',
    });

    const cellNov30 = model.cells[0];
    expect(cellNov30).toEqual({
      ymd: '2026-11-30',
      day: 30,
      state: { isToday: false, isSelected: false, isOutsideMonth: true },
      visual: { circleBg: null, numColor: 'fg3', numWeight: '500', opacity: 0.6 },
      dots: [],
      count: 0,
      a11yLabel: '11월 30일 월요일, 없음',
    });

    expect(model.selected.header).toEqual({ title: '오늘', sub: '12월 7일 월요일' });
    expect(model.selected.rows).toHaveLength(2);
    expect(model.undatedNotice).toEqual({
      count: 1,
      text: '마감일 없는 과제 1개는 목록에서 볼 수 있어요',
    });
  });
});
