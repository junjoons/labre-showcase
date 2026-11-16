import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAnchor,
  resolveTemporal,
  semesterRange,
  type AnchorContext,
  type TemporalExpr,
} from './lecture';
import { findPeriod } from './range';

// 수업 녹음에서 모델이 낸 구조화 시간 표현을 수업 날짜로 계산한다(D-217). 서울 계산은 명시 오프셋이라 로컬 시간대와 상관없다.
// 수업 2026-11-16(월) 10:30 서울 = 01:30Z
const MON = new Date('2026-11-16T01:30:00Z');
const anchor = (at: Date = MON, opts?: Parameters<typeof buildAnchor>[1]): AnchorContext =>
  buildAnchor(at, opts);
const date = (expr: TemporalExpr, a: AnchorContext = anchor()) => resolveTemporal(expr, a).date;

describe('AnchorContext(서버가 만든다)', () => {
  it('수업 날짜·요일·이번 주·다음 주(월요일 시작)·학기 범위를 서울 기준으로 만든다', () => {
    const a = anchor();
    expect(a.lecture_date).toBe('2026-11-16');
    expect(a.lecture_weekday).toBe('MON');
    expect(a.week_starts_on).toBe('MON');
    expect(a.timezone).toBe('Asia/Seoul');
    expect(a.this_week).toEqual({
      mon: '2026-11-16',
      tue: '2026-11-17',
      wed: '2026-11-18',
      thu: '2026-11-19',
      fri: '2026-11-20',
      sat: '2026-11-21',
      sun: '2026-11-22',
    });
    expect(a.next_week.mon).toBe('2026-11-23');
    expect(a.next_week.sun).toBe('2026-11-29');
    expect(a.semester).toEqual({ start: '2026-09-01', end: '2026-12-31' });
    expect(a.course_sessions).toEqual([]);
  });

  it('서울 자정 직후(UTC로는 전날) 수업은 서울 날짜를 쓴다', () => {
    const a = anchor(new Date('2026-11-15T15:10:00Z'));
    expect(a.lecture_date).toBe('2026-11-16');
    expect(a.lecture_weekday).toBe('MON');
  });

  it('시간표가 있으면 수업 다음 날부터 8주 회차를 만든다', () => {
    const a = anchor(MON, {
      sessions: [
        { day: 1, start: 630, end: 705 },
        { day: 3, start: 630, end: 705 },
      ],
    });
    expect(a.course_sessions.slice(0, 3)).toEqual([
      { n: 1, date: '2026-11-18', weekday: 'WED', start: '10:30', end: '11:45' },
      { n: 2, date: '2026-11-23', weekday: 'MON', start: '10:30', end: '11:45' },
      { n: 3, date: '2026-11-25', weekday: 'WED', start: '10:30', end: '11:45' },
    ]);
    expect(a.course_sessions).toHaveLength(16);
  });

  it('학기 끝은 range.ts의 이번 학기와 같은 경계다', () => {
    for (const ymd of [
      '2026-01-10',
      '2026-02-28',
      '2026-03-02',
      '2026-06-30',
      '2026-07-15',
      '2026-08-31',
      '2026-09-01',
      '2026-12-31',
    ]) {
      const now = new Date(`${ymd}T03:00:00Z`);
      expect(semesterRange(ymd).end).toBe(findPeriod('이번 학기', now)!.to);
    }
    expect(semesterRange('2026-04-01').start).toBe('2026-03-01');
    expect(semesterRange('2026-02-01').start).toBe('2026-01-01');
    expect(semesterRange('2026-07-20').start).toBe('2026-07-01');
  });
});

describe('보고서 검산 예시(수업일 2026-11-16 월)', () => {
  it('다음 주 화요일 11/24, 이번 주 금요일 11/20, 모레·내일모레 11/18, 담주 수요일 11/25', () => {
    expect(date({ kind: 'weekday_in_week', week_offset: 1, weekday: 'TUE' })).toBe('2026-11-24');
    expect(date({ kind: 'weekday_in_week', week_offset: 0, weekday: 'FRI' })).toBe('2026-11-20');
    // 모레·내일모레는 모델이 relative_days 2로 낸다
    expect(date({ kind: 'relative_days', days: 2 })).toBe('2026-11-18');
    // 담주 = 다음 주
    expect(date({ kind: 'weekday_in_week', week_offset: 1, weekday: 'WED' })).toBe('2026-11-25');
  });

  it('검산을 모두 통과하면 확인 필요가 아니고 후보는 그 날짜 하나다', () => {
    const r = resolveTemporal(
      { kind: 'weekday_in_week', week_offset: 1, weekday: 'TUE' },
      anchor(),
    );
    expect(r).toEqual({
      date: '2026-11-24',
      time: null,
      candidates: ['2026-11-24'],
      checks: ['time_unknown'],
      needsConfirmation: false,
    });
  });
});

describe('표현별 계산', () => {
  it('absolute: 연도가 없으면 학기 범위로 정한다(학기 시작 전 날짜는 다음 해)', () => {
    expect(date({ kind: 'absolute', month: 11, day: 25 })).toBe('2026-11-25');
    const jan = resolveTemporal({ kind: 'absolute', month: 1, day: 5 }, anchor());
    expect(jan.date).toBe('2027-01-05');
    expect(jan.checks).toContain('outside_semester');
    expect(jan.needsConfirmation).toBe(true);
    expect(date({ kind: 'absolute', month: 12, day: 1, year: 2026 })).toBe('2026-12-01');
  });

  it('absolute: 없는 날짜는 계산하지 않는다', () => {
    const r = resolveTemporal({ kind: 'absolute', month: 2, day: 30 }, anchor());
    expect(r.date).toBeNull();
    expect(r.candidates).toEqual([]);
    expect(r.checks).toContain('invalid_date');
    expect(r.needsConfirmation).toBe(true);
  });

  it('next_weekday: 오늘 포함 다가오는 그 요일', () => {
    expect(date({ kind: 'next_weekday', weekday: 'FRI' })).toBe('2026-11-20');
    const today = resolveTemporal({ kind: 'next_weekday', weekday: 'MON' }, anchor());
    expect(today.date).toBe('2026-11-16');
    expect(today.checks).toContain('today');
    expect(today.needsConfirmation).toBe(true);
  });

  it('next_session: 시간표가 있으면 다음 회차, 없으면 확인 필요', () => {
    const a = anchor(MON, { sessions: [{ day: 3, start: 600, end: 690 }] });
    expect(date({ kind: 'next_session', offset: 1 }, a)).toBe('2026-11-18');
    expect(date({ kind: 'next_session', offset: 2 }, a)).toBe('2026-11-25');
    const none = resolveTemporal({ kind: 'next_session', offset: 1 }, anchor());
    expect(none.date).toBeNull();
    expect(none.checks).toContain('no_schedule');
    expect(none.needsConfirmation).toBe(true);
  });

  it('event_relative: 학사 일정 값이 없으면 확인 필요, 있으면 계산한다', () => {
    const none = resolveTemporal(
      { kind: 'event_relative', event: 'final', relation: 'week_before' },
      anchor(),
    );
    expect(none.date).toBeNull();
    expect(none.checks).toContain('no_academic_calendar');
    expect(none.needsConfirmation).toBe(true);
    const a = anchor(MON, { final: { start: '2026-12-14', end: '2026-12-18' } });
    expect(date({ kind: 'event_relative', event: 'final', relation: 'week_before' }, a)).toBe(
      '2026-12-07',
    );
    expect(date({ kind: 'event_relative', event: 'final', relation: 'day_before' }, a)).toBe(
      '2026-12-13',
    );
    expect(date({ kind: 'event_relative', event: 'final', relation: 'week_of' }, a)).toBe(
      '2026-12-14',
    );
  });

  it('unresolved는 날짜 없이 확인 필요', () => {
    const r = resolveTemporal({ kind: 'unresolved', reason: '조만간' }, anchor());
    expect(r).toMatchObject({ date: null, candidates: [], needsConfirmation: true });
    expect(r.checks).toContain('unresolved');
  });
});

describe('규칙 검산', () => {
  it('말한 요일과 계산한 요일이 다르면 확인 필요(11/20은 금요일)', () => {
    const ok = resolveTemporal({ kind: 'absolute', month: 11, day: 20, weekday: 'FRI' }, anchor());
    expect(ok.checks).not.toContain('weekday_mismatch');
    expect(ok.needsConfirmation).toBe(false);
    const bad = resolveTemporal({ kind: 'absolute', month: 11, day: 20, weekday: 'THU' }, anchor());
    expect(bad.checks).toContain('weekday_mismatch');
    expect(bad.date).toBe('2026-11-20');
    expect(bad.needsConfirmation).toBe(true);
  });

  it('과거 날짜는 고를 수 없고, 오늘은 확인 필요', () => {
    const past = resolveTemporal(
      { kind: 'weekday_in_week', week_offset: -1, weekday: 'FRI' },
      anchor(),
    );
    expect(past).toMatchObject({ date: null, candidates: [], needsConfirmation: true });
    expect(past.checks).toContain('past_date');
    const thisMonday = resolveTemporal({ kind: 'relative_days', days: 0 }, anchor());
    expect(thisMonday).toMatchObject({ date: '2026-11-16', needsConfirmation: true });
    expect(thisMonday.checks).toContain('today');
  });

  it('시각은 말했을 때만 남기고, 틀린 시각 글은 버린다', () => {
    expect(
      resolveTemporal({ kind: 'relative_days', days: 1, time: '15:00' }, anchor()),
    ).toMatchObject({
      date: '2026-11-17',
      time: '15:00',
      checks: [],
      needsConfirmation: false,
    });
    const bad = resolveTemporal({ kind: 'relative_days', days: 1, time: '25:00' }, anchor());
    expect(bad.time).toBeNull();
    expect(bad.checks).toContain('time_unknown');
  });

  it('토·일 수업의 다음 주 월·화요일은 후보 둘(월요일 시작·일요일 시작 해석)이고 미리 고르지 않는다', () => {
    const sun = anchor(new Date('2026-11-22T02:00:00Z'));
    expect(sun.lecture_weekday).toBe('SUN');
    const r = resolveTemporal({ kind: 'weekday_in_week', week_offset: 1, weekday: 'MON' }, sun);
    expect(r).toMatchObject({
      date: null,
      candidates: ['2026-11-23', '2026-11-30'],
      needsConfirmation: true,
    });
    expect(r.checks).toContain('week_boundary');
    const sat = anchor(new Date('2026-11-21T02:00:00Z'));
    expect(
      resolveTemporal({ kind: 'weekday_in_week', week_offset: 1, weekday: 'TUE' }, sat).candidates,
    ).toEqual(['2026-11-24', '2026-12-01']);
    // 수요일은 경계가 아니다
    expect(
      resolveTemporal({ kind: 'weekday_in_week', week_offset: 1, weekday: 'WED' }, sun).candidates,
    ).toEqual(['2026-11-25']);
  });

  it('범위 밖 값(주 오프셋, 일수, 회차)은 계산하지 않는다', () => {
    for (const expr of [
      { kind: 'weekday_in_week', week_offset: 5, weekday: 'MON' },
      { kind: 'relative_days', days: 400 },
      { kind: 'next_session', offset: 0 },
    ] as TemporalExpr[]) {
      const r = resolveTemporal(
        expr,
        anchor(MON, { sessions: [{ day: 3, start: 600, end: 690 }] }),
      );
      expect(r.date).toBeNull();
      expect(r.checks).toContain('out_of_range');
    }
  });
});

describe('로컬 시간대에 기대지 않는다', () => {
  // shared에는 node 타입이 없어 전역에서 꺼낸다
  const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } })
    .process.env;
  const original = env.TZ;
  afterEach(() => {
    env.TZ = original;
  });

  it('TZ=UTC·America/Los_Angeles·Asia/Seoul에서 같은 결과', () => {
    const run = () => {
      const a = buildAnchor(new Date('2026-11-15T15:10:00Z'), {
        sessions: [{ day: 3, start: 600, end: 690 }],
      });
      return [
        a.lecture_date,
        a.this_week.fri,
        date({ kind: 'weekday_in_week', week_offset: 1, weekday: 'TUE' }, a),
        date({ kind: 'relative_days', days: 2 }, a),
        date({ kind: 'next_session', offset: 1 }, a),
        date({ kind: 'absolute', month: 11, day: 20 }, a),
      ];
    };
    const results = ['UTC', 'America/Los_Angeles', 'Asia/Seoul'].map((tz) => {
      env.TZ = tz;
      return run();
    });
    expect(results[0]).toEqual([
      '2026-11-16',
      '2026-11-20',
      '2026-11-24',
      '2026-11-18',
      '2026-11-18',
      '2026-11-20',
    ]);
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });
});
