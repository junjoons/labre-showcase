import { describe, expect, it } from 'vitest';
import type { DeadlineItem, OverdueSummary, WeekReminder } from '../../data/types';
import { summarize } from './remaining';
import { buildSchedule, type BuildScheduleInput } from './scheduleModel';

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

/** 시안 예시 전체 데이터(AC7, 기준 시각 2026-12-07 월 13:45 서울) */
function designFixture(): BuildScheduleInput {
  const overdue: OverdueSummary = {
    items: [
      deadline({
        id: 'overdue-hw3',
        title: 'HW3 Solutions',
        summaryTitle: '과제 3 풀이 올리기',
        course: '회로이론',
        ymd: '2026-11-13',
        time: '23:59',
        itemKind: 'assignment',
      }),
    ],
    total: 1,
  };

  const items: DeadlineItem[] = [
    // 끝난 것(오늘 앞 7일 안, 낸 과제)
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
    // 오늘(토론, 23:59 마감 급함)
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
    // 다음 주 이후(목록에 안 들어감, 달력이 맡음)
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
    // 끝난 것(지난 알림 1)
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
    // 오늘(지난 알림)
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
    // 이번 주(도서관 책 반납)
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
    // 다음 주(매주 월요일 알림)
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

  return { overdue, items, undated, reminders, now: NOW, filter: 'all' };
}

describe('buildSchedule(D-521)', () => {
  it('시안 예시 데이터(2026-12-07 월 13:45 서울)의 묶음 순서·머리·행·끝난 것·요약을 통째로 맞춘다', () => {
    const model = buildSchedule(designFixture());

    expect(
      model.sections.map((s) => ({ key: s.key, title: s.title, sub: s.sub, tone: s.tone })),
    ).toEqual([
      { key: 'overdue', title: '지난 마감', sub: '안 낸 것 1', tone: 'warn' },
      { key: 'today', title: '오늘', sub: '12월 7일 월요일', tone: 'normal' },
      { key: 'week', title: '이번 주', sub: '12/8 – 12/13', tone: 'normal' },
      { key: 'next', title: '다음 주', sub: '12/14 – 12/20', tone: 'normal' },
      { key: 'undated', title: '마감일 없음', sub: 'LMS에 날짜가 없는 과제', tone: 'normal' },
    ]);

    // 지난 마감 1
    expect(model.sections[0]?.rows.map((r) => [r.title, r.right])).toEqual([
      ['과제 3 풀이 올리기', { l1: '금 11/13', tag: '마감 지남', tone: 'overdue' }],
    ]);

    // 오늘 2 (시각 순: 09:00 알림 지남 → 23:59 토론 마감 급함)
    expect(model.sections[1]?.rows.map((r) => [r.title, r.right, r.past])).toEqual([
      ['과제 확인', { l1: '09:00', l2: '알림 지남', tone: 'muted' }, true],
      ['오피오이드 위기 토론 글 올리기', { l1: '23:59', l2: '마감', tone: 'urgent' }, false],
    ]);

    // 이번 주 3 (수 12/9 18:00 알림 → 목 12/10 16:00 시작 → 금 12/11 23:59 마감)
    expect(model.sections[2]?.rows.map((r) => [r.title, r.right])).toEqual([
      ['도서관 책 반납', { l1: '수 12/9', l2: '18:00 알림', tone: 'normal' }],
      ['과목A 기말고사', { l1: '목 12/10', l2: '16:00 시작', tone: 'normal' }],
      ['15주차 강의 영상 끝까지 보기', { l1: '금 12/11', l2: '23:59 마감', tone: 'normal' }],
    ]);

    // 다음 주 3 (월 12/14 09:00 알림 → 월 12/14 23:59 과제 → 목 12/17 23:59 과제; 12/22는 제외)
    expect(model.sections[3]?.rows.map((r) => [r.title, r.right])).toEqual([
      ['과제 확인', { l1: '월 12/14', l2: '09:00 알림', tone: 'normal' }],
      ['팀 발표 PPT와 대본 올리기', { l1: '월 12/14', l2: '23:59 마감', tone: 'normal' }],
      ['기말 프로젝트 보고서 올리기', { l1: '목 12/17', l2: '23:59 마감', tone: 'normal' }],
    ]);

    // 마감일 없음 1
    expect(model.sections[4]?.rows.map((r) => [r.title, r.right])).toEqual([
      ['자율 실습 과제', { l1: '날짜 없음', tone: 'muted' }],
    ]);

    // 끝난 것 2 (낸 과제 1 + 지난 알림 1)
    expect(model.ended.count).toBe(2);
    expect(model.ended.label).toBe('끝난 것 2 · 낸 과제와 지난 알림');
    expect(model.ended.rows.map((r) => [r.title, r.right, r.done, r.past])).toEqual([
      ['수강신청 장바구니 확인', { l1: '일 12/6', l2: '알림 지남', tone: 'muted' }, false, true],
      ['14주 실습 코드 올리기', { l1: '금 12/4', l2: '냈어요', tone: 'done' }, true, false],
    ]);

    // 위 요약 줄
    expect(model.summary).toEqual({ left: 3, dueToday: 1 });
    expect(model.summaryText).toBe('이번 주 남은 할 일 3개 · 오늘 마감 1개');
    expect(model.summaryParts).toEqual([
      { text: '이번 주 남은 할 일 3개 · ', emphasis: false },
      { text: '오늘 마감 1개', emphasis: true },
    ]);

    // 빈 화면 아님
    expect(model.empty).toEqual({ show: false, title: '', body: '', showAllButton: false });
  });

  it('같은 시각이면 과제·토론·일정이 알림보다 먼저 온다', () => {
    const model = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [deadline({ id: 'd-same', ymd: '2026-12-08', time: '18:00' })],
      undated: [],
      reminders: [
        reminder({
          id: 'r-same',
          ymd: '2026-12-08',
          time: '18:00',
          at: '2026-12-08T18:00:00+09:00',
        }),
      ],
      now: NOW,
      filter: 'all',
    });
    expect(model.sections[0]?.rows.map((r) => `${r.kind}:${r.id}`)).toEqual([
      'assignment:d-same',
      'reminder:r-same',
    ]);
  });

  it('오늘·앞으로인 낸 과제는 원래 날짜 묶음에 체크 표시(done)로 남고, 7일 안 지난 낸 과제는 끝난 것으로 간다', () => {
    const model = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [
        deadline({ id: 'old-8d', ymd: '2026-11-29', time: '23:59', submitted: true }), // 8일 전 -> 범위 밖
        deadline({ id: 'old-7d', ymd: '2026-11-30', time: '23:59', submitted: true }), // 7일 전 -> 끝난 것
        deadline({ id: 'past-unsubmitted', ymd: '2026-12-05', time: '23:59', submitted: false }), // 안 낸 지난 마감 -> 끝난 것 아님
        deadline({
          id: 'past-event',
          source: '학과',
          itemKind: undefined,
          ymd: '2026-12-05',
          time: '15:00',
        }), // 지난 일정 -> 끝난 것
        deadline({ id: 'done-today', ymd: '2026-12-07', time: '23:59', submitted: true }),
        deadline({ id: 'done-week', ymd: '2026-12-10', time: '23:59', submitted: true }),
      ],
      undated: [],
      reminders: [],
      now: NOW,
      filter: 'all',
    });

    expect(model.sections.map((s) => s.key)).toEqual(['today', 'week']);
    expect(model.sections[0]?.rows[0]?.done).toBe(true);
    expect(model.sections[0]?.rows[0]?.right).toEqual({ l1: '23:59', l2: '냈어요', tone: 'done' });
    expect(model.sections[1]?.rows[0]?.done).toBe(true);
    expect(model.sections[1]?.rows[0]?.right).toEqual({
      l1: '목 12/10',
      l2: '냈어요',
      tone: 'done',
    });

    // 끝난 것: 7일 전 낸 과제 + 5일 지난 일정 (8일 전과 안 낸 지난 마감은 제외)
    expect(model.ended.rows.map((r) => r.id)).toEqual(['past-event', 'old-7d']);
    // 낸 과제는 요약 줄 남은 할 일에 세지 않는다
    expect(model.summary).toEqual({ left: 0, dueToday: 0 });
    expect(model.summaryText).toBe('이번 주 남은 할 일 없음');
  });

  it('지난 마감 total이 items보다 크면 설명에 total을 쓰고 "외 K개 더" 정보를 돌려준다', () => {
    const model = buildSchedule({
      overdue: {
        items: [
          deadline({ id: 'o1', ymd: '2026-11-20', time: '23:59' }),
          deadline({ id: 'o2', ymd: '2026-11-15', time: '23:59' }),
          deadline({ id: 'o3', ymd: '2026-11-10', time: '23:59' }),
        ],
        total: 5,
      },
      items: [],
      undated: [],
      reminders: [],
      now: NOW,
      filter: 'all',
    });

    expect(model.sections).toHaveLength(1);
    expect(model.sections[0]?.sub).toBe('안 낸 것 5');
    expect(model.sections[0]?.moreLabel).toBe('외 2개 더');
    expect(model.sections[0]?.moreCount).toBe(2);
  });

  it('오늘 마감이지만 이미 지난 시각은 오늘 묶음에 흐리게 남고 요약에는 세지 않는다', () => {
    const model = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [
        deadline({ id: 'today-past', ymd: '2026-12-07', time: '10:00', itemKind: 'assignment' }),
        deadline({ id: 'week-left', ymd: '2026-12-09', time: '23:59', itemKind: 'assignment' }),
      ],
      undated: [],
      reminders: [],
      now: NOW,
      filter: 'all',
    });

    expect(model.sections.map((s) => s.key)).toEqual(['today', 'week']);
    expect(model.sections[0]?.rows[0]?.past).toBe(true);
    expect(model.sections[0]?.rows[0]?.right).toEqual({
      l1: '10:00',
      l2: '지났어요',
      tone: 'muted',
    });
    expect(model.summary).toEqual({ left: 1, dueToday: 0 });
    expect(model.summaryText).toBe('이번 주 남은 할 일 1개');
    expect(model.summaryParts).toEqual([{ text: '이번 주 남은 할 일 1개', emphasis: false }]);
  });

  it('overdue.items와 items에 같은 항목이 겹치면 지난 마감에만 한 번 보인다', () => {
    const dup = deadline({ id: 'dup-today', ymd: '2026-12-07', time: '10:00' });
    const model = buildSchedule({
      overdue: { items: [dup], total: 1 },
      items: [dup],
      undated: [],
      reminders: [],
      now: NOW,
      filter: 'all',
    });
    expect(model.sections.map((s) => s.key)).toEqual(['overdue']);
    expect(model.sections[0]?.rows).toHaveLength(1);
  });

  it('요약 줄은 remaining.summarize와 같은 서울 시각 판정을 쓰되 범위·제출·종류 기준이 다르다', () => {
    // 2026-12-07 월 23:59 서울 = 2026-12-07T14:59:00Z
    const seoul2359 = new Date('2026-12-07T14:59:00Z');
    const items = [
      deadline({ id: 'a', ymd: '2026-12-07', time: '23:59', itemKind: 'assignment' }), // 정각 남음 + 오늘 마감
      deadline({ id: 'b', ymd: '2026-12-07', time: '23:59', source: '학과', itemKind: undefined }), // 오늘 일정: left O, dueToday X
      deadline({ id: 'c', ymd: '2026-12-08', time: '10:00', itemKind: 'assignment' }), // 내일 과제: left O, dueToday X
      deadline({
        id: 'd',
        ymd: '2026-12-08',
        time: '12:00',
        itemKind: 'assignment',
        submitted: true,
      }), // 낸 과제: left X
      deadline({ id: 'e', ymd: '2026-12-14', time: '10:00', itemKind: 'assignment' }), // 다음 주: left X
    ];

    // remaining.summarize는 제출 여부·이번 주 일요일 상한을 안 가르고 내일(tomorrow)을 센다.
    expect(summarize(items, seoul2359)).toEqual({ remaining: 5, tomorrow: 2 });

    // buildSchedule.summary는 이번 주 일요일까지·미제출만 세고, 오늘 마감(dueToday)은 과제·토론만 센다.
    const model = buildSchedule({
      overdue: { items: [], total: 0 },
      items,
      undated: [],
      reminders: [],
      now: seoul2359,
      filter: 'all',
    });
    expect(model.summary).toEqual({ left: 3, dueToday: 1 });
  });

  it('자정 경계(서울 12/8 00:00 = UTC 12/7 15:00)에 오늘·이번 주·끝난 것이 서울 날짜로 바뀐다', () => {
    const seoulTue0000 = new Date('2026-12-07T15:00:00Z');
    const model = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [
        deadline({ id: 'mon-done', ymd: '2026-12-07', time: '23:59', submitted: true }),
        deadline({ id: 'tue-00', ymd: '2026-12-08', time: '00:00', itemKind: 'assignment' }),
        deadline({ id: 'wed', ymd: '2026-12-09', time: '12:00', itemKind: 'assignment' }),
      ],
      undated: [],
      reminders: [],
      now: seoulTue0000,
      filter: 'all',
    });

    expect(model.sections.map((s) => [s.key, s.sub])).toEqual([
      ['today', '12월 8일 화요일'],
      ['week', '12/9 – 12/13'],
    ]);
    expect(model.sections[0]?.rows[0]?.right).toEqual({ l1: '00:00', l2: '마감', tone: 'urgent' });
    expect(model.ended.rows.map((r) => r.id)).toEqual(['mon-done']);
    expect(model.summary).toEqual({ left: 2, dueToday: 1 });
  });

  it('주말 경계: 토요일이면 이번 주 설명이 단일 날짜이고, 일요일이면 이번 주 묶음 없이 다음 주 월요일이 내일(urgent)로 보인다', () => {
    // 2026-12-12 토 13:45 서울 = 04:45Z
    const sat = new Date('2026-12-12T04:45:00Z');
    const satModel = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [deadline({ id: 'sun-item', ymd: '2026-12-13', time: '23:59' })],
      undated: [],
      reminders: [],
      now: sat,
      filter: 'all',
    });
    expect(satModel.sections.map((s) => [s.key, s.sub])).toEqual([['week', '12/13']]);
    expect(satModel.sections[0]?.rows[0]?.right).toEqual({
      l1: '내일',
      l2: '23:59 마감',
      tone: 'urgent',
    });

    // 2026-12-13 일 13:45 서울 = 04:45Z
    const sun = new Date('2026-12-13T04:45:00Z');
    const sunModel = buildSchedule({
      overdue: { items: [], total: 0 },
      items: [deadline({ id: 'mon-next', ymd: '2026-12-14', time: '23:59' })],
      undated: [],
      reminders: [],
      now: sun,
      filter: 'all',
    });
    expect(sunModel.sections.map((s) => [s.key, s.sub])).toEqual([['next', '12/14 – 12/20']]);
    expect(sunModel.sections[0]?.rows[0]?.right).toEqual({
      l1: '내일',
      l2: '23:59 마감',
      tone: 'urgent',
    });
    expect(sunModel.summary).toEqual({ left: 0, dueToday: 0 });
  });

  describe('거르기 5종(all·assignment·discussion·event·reminder)과 끝난 것 문구', () => {
    it('종류별 거르기가 묶음·끝난 것 문구를 바꾸고 요약 줄은 전체 기준을 유지한다', () => {
      const base = designFixture();
      // 토론·일정 끝난 것도 함께 넣어 5종 문구를 모두 검증
      const withAllEnded: BuildScheduleInput = {
        ...base,
        items: [
          ...base.items,
          deadline({
            id: 'done-disc',
            itemKind: 'discussion',
            ymd: '2026-12-05',
            time: '23:59',
            submitted: true,
          }),
          deadline({
            id: 'past-ev',
            source: '학과',
            itemKind: undefined,
            ymd: '2026-12-05',
            time: '15:00',
          }),
        ],
      };

      const all = buildSchedule({ ...withAllEnded, filter: 'all' });
      expect(all.ended.label).toBe('끝난 것 4 · 낸 과제와 지난 알림');

      const assign = buildSchedule({ ...withAllEnded, filter: 'assignment' });
      expect(assign.sections.map((s) => s.key)).toEqual(['overdue', 'week', 'next', 'undated']);
      expect(assign.ended.label).toBe('끝난 것 1 · 낸 과제');
      expect(assign.summary).toEqual({ left: 3, dueToday: 1 });

      const disc = buildSchedule({ ...withAllEnded, filter: 'discussion' });
      expect(disc.sections.map((s) => s.key)).toEqual(['today']);
      expect(disc.ended.label).toBe('끝난 것 1 · 낸 토론');
      expect(disc.summary).toEqual({ left: 3, dueToday: 1 });

      const ev = buildSchedule({ ...withAllEnded, filter: 'event' });
      expect(ev.sections.map((s) => s.key)).toEqual(['week']);
      expect(ev.ended.label).toBe('끝난 것 1 · 지난 일정');
      expect(ev.summary).toEqual({ left: 3, dueToday: 1 });

      const rem = buildSchedule({ ...withAllEnded, filter: 'reminder' });
      expect(rem.sections.map((s) => s.key)).toEqual(['today', 'week', 'next']);
      expect(rem.ended.label).toBe('끝난 것 1 · 지난 알림');
      expect(rem.summary).toEqual({ left: 3, dueToday: 1 });
    });
  });

  describe('빈 화면 글', () => {
    const emptyInput: Omit<BuildScheduleInput, 'filter'> = {
      overdue: { items: [], total: 0 },
      items: [],
      undated: [],
      reminders: [],
      now: NOW,
    };

    it('전체가 비면 기본 빈 화면 제목·본문을 돌려주고 전체 보기 버튼은 숨긴다', () => {
      const model = buildSchedule({ ...emptyInput, filter: 'all' });
      expect(model.sections).toEqual([]);
      expect(model.ended).toEqual({ count: 0, label: '', rows: [] });
      expect(model.summaryText).toBe('이번 주 남은 할 일 없음');
      expect(model.empty).toEqual({
        show: true,
        title: '이번 주 할 일이 없어요',
        body: '새 과제나 공지가 올라오면 무엇을 해야 하는지 정리해서 여기에 올려 둘게요.',
        showAllButton: false,
      });
    });

    it('종류를 걸러서 비면 조사 이/가를 맞춘 제목과 showAllButton=true를 돌려준다', () => {
      expect(buildSchedule({ ...emptyInput, filter: 'assignment' }).empty).toEqual({
        show: true,
        title: '과제가 없어요',
        body: '',
        showAllButton: true,
      });
      expect(buildSchedule({ ...emptyInput, filter: 'discussion' }).empty).toEqual({
        show: true,
        title: '토론이 없어요',
        body: '',
        showAllButton: true,
      });
      expect(buildSchedule({ ...emptyInput, filter: 'event' }).empty).toEqual({
        show: true,
        title: '일정이 없어요',
        body: '',
        showAllButton: true,
      });
      expect(buildSchedule({ ...emptyInput, filter: 'reminder' }).empty).toEqual({
        show: true,
        title: '알림이 없어요',
        body: '',
        showAllButton: true,
      });
    });
  });
});
