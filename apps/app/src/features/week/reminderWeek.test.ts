import { describe, expect, it } from 'vitest';
import { expandWeekReminders, type ReminderRoutineRow, type ReminderRunRow } from './reminderWeek';

// 2026-03-02(월) 00:00+09:00 ~ 2026-03-09(월) 00:00+09:00
const FROM = new Date('2026-03-02T00:00:00+09:00').toISOString();
const TO = new Date('2026-03-09T00:00:00+09:00').toISOString();
const NOW = new Date('2026-03-04T11:12:00+09:00').toISOString();

const baseRoutine = (overrides: Partial<ReminderRoutineRow> = {}): ReminderRoutineRow => ({
  id: 'r-1',
  seq: 1,
  title: '알림',
  status: 'active',
  trigger_type: 'once',
  run_at: null,
  rrule: null,
  dtstart_local: null,
  until_at: null,
  ...overrides,
});

describe('expandWeekReminders', () => {
  it('once는 run_at이 [from, to) 안이면 1건, 밖이면 0건이다', () => {
    const routines: ReminderRoutineRow[] = [
      baseRoutine({
        id: 'before',
        seq: 1,
        title: '지난주',
        run_at: new Date('2026-03-01T23:59:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'start-edge',
        seq: 2,
        title: '월요일 자정',
        run_at: FROM,
      }),
      baseRoutine({
        id: 'in-week',
        seq: 3,
        title: '도서관 책 반납',
        run_at: new Date('2026-03-05T18:00:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'end-edge',
        seq: 4,
        title: '다음주 월요일 자정',
        run_at: TO,
      }),
    ];

    const out = expandWeekReminders(routines, [], FROM, TO, NOW);
    expect(out).toEqual([
      {
        id: `start-edge:at:${FROM}`,
        routineId: 'start-edge',
        seq: 2,
        title: '월요일 자정',
        ymd: '2026-03-02',
        time: '00:00',
        at: FROM,
        trigger: 'once',
        past: true,
      },
      {
        id: `in-week:at:${new Date('2026-03-05T18:00:00+09:00').toISOString()}`,
        routineId: 'in-week',
        seq: 3,
        title: '도서관 책 반납',
        ymd: '2026-03-05',
        time: '18:00',
        at: new Date('2026-03-05T18:00:00+09:00').toISOString(),
        trigger: 'once',
        past: false,
      },
    ]);
  });

  it('매주 월 09:00 반복은 한 주에 1건을 만든다(초가 붙은 dtstart_local도 받는다)', () => {
    const r = baseRoutine({
      id: 'weekly-mon',
      seq: 2,
      title: '과제 확인',
      trigger_type: 'recurring',
      rrule: 'FREQ=WEEKLY;BYDAY=MO',
      dtstart_local: '2026-02-23T09:00:00',
    });

    const out = expandWeekReminders([r], [], FROM, TO, NOW);
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({
      id: `weekly-mon:at:${new Date('2026-03-02T09:00:00+09:00').toISOString()}`,
      routineId: 'weekly-mon',
      seq: 2,
      title: '과제 확인',
      ymd: '2026-03-02',
      time: '09:00',
      at: new Date('2026-03-02T09:00:00+09:00').toISOString(),
      trigger: 'recurring',
      past: true,
    });
  });

  it('매일 반복은 한 주에 7건을 만든다', () => {
    const r = baseRoutine({
      id: 'daily',
      seq: 3,
      title: '영단어 암기',
      trigger_type: 'recurring',
      rrule: 'FREQ=DAILY',
      dtstart_local: '2026-03-01T08:30',
    });

    const out = expandWeekReminders([r], [], FROM, TO, NOW);
    expect(out).toHaveLength(7);
    expect(out.map((x) => x.ymd)).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
    ]);
    expect(out.every((x) => x.time === '08:30')).toBe(true);
  });

  it('until_at이 지난 회차는 만들지 않는다', () => {
    const r = baseRoutine({
      id: 'until-daily',
      seq: 4,
      title: '집중 주간',
      trigger_type: 'recurring',
      rrule: 'FREQ=DAILY',
      dtstart_local: '2026-03-02T09:00',
      until_at: new Date('2026-03-04T09:00:00+09:00').toISOString(),
    });

    const out = expandWeekReminders([r], [], FROM, TO, NOW);
    expect(out.map((x) => x.ymd)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04']);
  });

  it('반복 회차 중 skipped·cancelled된 회차는 제외한다(occurrence_key와 시각 대조)', () => {
    const r = baseRoutine({
      id: 'daily-skip',
      seq: 5,
      title: '물 마시기',
      trigger_type: 'recurring',
      rrule: 'FREQ=DAILY',
      dtstart_local: '2026-03-02T10:00',
    });
    const tueIso = new Date('2026-03-03T10:00:00+09:00').toISOString();
    const thuIso = new Date('2026-03-05T10:00:00+09:00').toISOString();
    const runs: ReminderRunRow[] = [
      // occurrence_key로 skipped 대조
      {
        routine_id: 'daily-skip',
        occurrence_key: `at:${tueIso}`,
        scheduled_for: tueIso,
        status: 'skipped',
      },
      // scheduled_for 시각(+09:00 표기)으로 cancelled 대조
      {
        routine_id: 'daily-skip',
        occurrence_key: 'at:2026-03-05T01:00:00Z',
        scheduled_for: '2026-03-05T10:00:00+09:00',
        status: 'cancelled',
      },
      // sent·pending은 유지
      {
        routine_id: 'daily-skip',
        occurrence_key: `at:${new Date('2026-03-02T10:00:00+09:00').toISOString()}`,
        scheduled_for: new Date('2026-03-02T10:00:00+09:00').toISOString(),
        status: 'sent',
      },
      {
        routine_id: 'daily-skip',
        occurrence_key: `at:${new Date('2026-03-06T10:00:00+09:00').toISOString()}`,
        scheduled_for: new Date('2026-03-06T10:00:00+09:00').toISOString(),
        status: 'pending',
      },
    ];

    const out = expandWeekReminders([r], runs, FROM, TO, NOW);
    expect(out.map((x) => x.ymd)).toEqual([
      '2026-03-02',
      '2026-03-04',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
    ]);
    expect(out.some((x) => x.at === thuIso)).toBe(false);
  });

  it('event는 routine_runs에서 [from, to) 안의 pending·sent 행만 낸다', () => {
    const ev = baseRoutine({
      id: 'ev-1',
      seq: 6,
      title: '마감 당일 알림',
      trigger_type: 'event',
    });
    const runs: ReminderRunRow[] = [
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-03',
        scheduled_for: new Date('2026-03-03T08:00:00+09:00').toISOString(),
        status: 'sent',
      },
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-05',
        scheduled_for: new Date('2026-03-05T08:00:00+09:00').toISOString(),
        status: 'pending',
      },
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-06',
        scheduled_for: new Date('2026-03-06T08:00:00+09:00').toISOString(),
        status: 'skipped',
      },
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-07',
        scheduled_for: new Date('2026-03-07T08:00:00+09:00').toISOString(),
        status: 'cancelled',
      },
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-08',
        scheduled_for: new Date('2026-03-08T08:00:00+09:00').toISOString(),
        status: 'failed',
      },
      {
        routine_id: 'ev-1',
        occurrence_key: 'day:2026-03-09',
        scheduled_for: new Date('2026-03-09T08:00:00+09:00').toISOString(),
        status: 'pending',
      },
    ];

    const out = expandWeekReminders([ev], runs, FROM, TO, NOW);
    expect(out).toEqual([
      {
        id: 'ev-1:day:2026-03-03',
        routineId: 'ev-1',
        seq: 6,
        title: '마감 당일 알림',
        ymd: '2026-03-03',
        time: '08:00',
        at: new Date('2026-03-03T08:00:00+09:00').toISOString(),
        trigger: 'event',
        past: true,
      },
      {
        id: 'ev-1:day:2026-03-05',
        routineId: 'ev-1',
        seq: 6,
        title: '마감 당일 알림',
        ymd: '2026-03-05',
        time: '08:00',
        at: new Date('2026-03-05T08:00:00+09:00').toISOString(),
        trigger: 'event',
        past: false,
      },
    ]);
  });

  it('paused·cancelled 루틴은 제외하고 active·completed만 포함한다', () => {
    const routines: ReminderRoutineRow[] = [
      baseRoutine({
        id: 'act',
        seq: 1,
        title: '활성',
        status: 'active',
        run_at: new Date('2026-03-05T10:00:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'comp',
        seq: 2,
        title: '완료됨',
        status: 'completed',
        run_at: new Date('2026-03-03T10:00:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'pau',
        seq: 3,
        title: '꺼짐',
        status: 'paused',
        run_at: new Date('2026-03-05T11:00:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'can',
        seq: 4,
        title: '취소됨',
        status: 'cancelled',
        run_at: new Date('2026-03-05T12:00:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'ev-paused',
        seq: 5,
        title: '꺼진 이벤트',
        status: 'paused',
        trigger_type: 'event',
      }),
    ];
    const runs: ReminderRunRow[] = [
      {
        routine_id: 'ev-paused',
        occurrence_key: 'day:2026-03-05',
        scheduled_for: new Date('2026-03-05T08:00:00+09:00').toISOString(),
        status: 'pending',
      },
    ];

    const out = expandWeekReminders(routines, runs, FROM, TO, NOW);
    expect(out.map((x) => x.routineId)).toEqual(['comp', 'act']);
  });

  it('결과는 at 오름차순으로 정렬되고 past는 at < now로 판정한다', () => {
    const routines: ReminderRoutineRow[] = [
      baseRoutine({
        id: 'future',
        seq: 1,
        title: '미래',
        run_at: new Date('2026-03-04T11:13:00+09:00').toISOString(),
      }),
      baseRoutine({
        id: 'exact',
        seq: 2,
        title: '정각',
        run_at: NOW,
      }),
      baseRoutine({
        id: 'past',
        seq: 3,
        title: '과거',
        run_at: new Date('2026-03-04T11:11:59+09:00').toISOString(),
      }),
    ];

    const out = expandWeekReminders(routines, [], FROM, TO, NOW);
    expect(out.map((x) => [x.routineId, x.past])).toEqual([
      ['past', true],
      ['exact', false],
      ['future', false],
    ]);
  });

  it('서울 자정 경계(일요일 23:30, 월요일 00:10)를 서울 날짜·시각으로 정확히 가른다', () => {
    // 2026-03-08(일) 23:30 KST = 2026-03-08T14:30:00Z
    // 2026-03-09(월) 00:10 KST = 2026-03-08T15:10:00Z
    const sunLate = '2026-03-08T14:30:00.000Z';
    const monEarly = '2026-03-08T15:10:00.000Z';
    const routines: ReminderRoutineRow[] = [
      baseRoutine({ id: 'sun', seq: 1, title: '일요일 밤', run_at: sunLate }),
      baseRoutine({ id: 'mon', seq: 2, title: '월요일 새벽', run_at: monEarly }),
    ];

    const thisWeek = expandWeekReminders(routines, [], FROM, TO, NOW);
    expect(thisWeek).toHaveLength(1);
    expect(thisWeek[0]).toMatchObject({
      routineId: 'sun',
      ymd: '2026-03-08',
      time: '23:30',
      at: sunLate,
    });

    const nextFrom = new Date('2026-03-09T00:00:00+09:00').toISOString();
    const nextTo = new Date('2026-03-16T00:00:00+09:00').toISOString();
    const nextWeek = expandWeekReminders(routines, [], nextFrom, nextTo, NOW);
    expect(nextWeek).toHaveLength(1);
    expect(nextWeek[0]).toMatchObject({
      routineId: 'mon',
      ymd: '2026-03-09',
      time: '00:10',
      at: monEarly,
    });
  });
});
