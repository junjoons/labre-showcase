import { describe, expect, it } from 'vitest';
import type { DeadlineItem, WeekReminder } from '../../data';
import { buildWeekDays, isWeekEmpty, reminderSubLine } from './weekModel';

const deadline = (
  id: string,
  ymd: string,
  time: string,
  tag: DeadlineItem['tag'] = '일반',
): DeadlineItem => ({
  id,
  title: id,
  ymd,
  time,
  source: 'LMS',
  tag,
  todo: '',
  why: '',
  originalUrl: '',
  confidence: 1,
});

const reminder = (
  id: string,
  ymd: string,
  time: string,
  trigger: WeekReminder['trigger'] = 'once',
  past = false,
): WeekReminder => ({
  id,
  routineId: `r-${id}`,
  seq: 1,
  title: id,
  ymd,
  time,
  at: `${ymd}T${time}:00+09:00`,
  trigger,
  past,
});

describe('buildWeekDays', () => {
  it('날짜 오름차순으로 묶고 같은 날 안에서는 시각 오름차순으로 마감과 리마인더를 섞는다', () => {
    const deadlines = [
      deadline('d-late', '2026-03-04', '23:59'),
      deadline('d-mid', '2026-03-04', '14:00'),
      deadline('d-next', '2026-03-06', '18:00'),
    ];
    const reminders = [
      reminder('r-late', '2026-03-04', '20:00'),
      reminder('r-early', '2026-03-04', '09:00', 'recurring'),
      reminder('r-next', '2026-03-06', '08:30', 'event'),
    ];

    const days = buildWeekDays(deadlines, reminders);
    expect(days.map((d) => d.ymd)).toEqual(['2026-03-04', '2026-03-06']);
    expect(days[0]?.entries.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'reminder:r-early',
      'deadline:d-mid',
      'reminder:r-late',
      'deadline:d-late',
    ]);
    expect(days[1]?.entries.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'reminder:r-next',
      'deadline:d-next',
    ]);
  });

  it('같은 시각이면 마감이 리마인더보다 먼저 온다', () => {
    const deadlines = [deadline('d-noon', '2026-03-05', '12:00')];
    const reminders = [reminder('r-noon', '2026-03-05', '12:00')];

    const days = buildWeekDays(deadlines, reminders);
    expect(days).toHaveLength(1);
    expect(days[0]?.entries.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'deadline:d-noon',
      'reminder:r-noon',
    ]);
  });

  it('리마인더만 있는 날도 날짜 묶음을 만들고 날짜 순으로 끼워 넣는다', () => {
    const deadlines = [
      deadline('d-mon', '2026-03-02', '18:00'),
      deadline('d-fri', '2026-03-06', '23:59'),
    ];
    const reminders = [
      reminder('r-wed-2', '2026-03-04', '15:00'),
      reminder('r-wed-1', '2026-03-04', '09:00', 'recurring'),
    ];

    const days = buildWeekDays(deadlines, reminders);
    expect(days.map((d) => d.ymd)).toEqual(['2026-03-02', '2026-03-04', '2026-03-06']);
    expect(days[1]?.entries.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'reminder:r-wed-1',
      'reminder:r-wed-2',
    ]);
  });

  it('바뀐 것·확인 필요 항목은 날짜 묶음에 들어가지 않는다', () => {
    const deadlines = [
      deadline('d-changed', '2026-03-03', '10:00', '변경'),
      deadline('d-check', '2026-03-03', '11:00', '확인 필요'),
      deadline('d-normal', '2026-03-03', '15:00', '일반'),
      deadline('d-opt', '2026-03-03', '16:00', '선택'),
    ];
    const reminders = [reminder('r-1', '2026-03-03', '12:00')];

    const days = buildWeekDays(deadlines, reminders);
    expect(days).toHaveLength(1);
    expect(days[0]?.entries.map((e) => `${e.kind}:${e.item.id}`)).toEqual([
      'reminder:r-1',
      'deadline:d-normal',
      'deadline:d-opt',
    ]);
  });

  it('마감과 리마인더가 모두 비면 빈 배열을 돌려준다', () => {
    expect(buildWeekDays([], [])).toEqual([]);
  });
});

describe('isWeekEmpty', () => {
  it('마감이 0건이어도 리마인더가 1건 이상이면 빈 화면이 아니다', () => {
    const emptyWeek = { deadlines: [], changes: [], needsCheck: [] };
    expect(isWeekEmpty(emptyWeek, [reminder('r1', '2026-03-04', '09:00')])).toBe(false);
  });

  it('마감(변경·확인 필요 포함)과 리마인더가 모두 0건일 때만 빈 화면이다', () => {
    expect(isWeekEmpty({ deadlines: [], changes: [], needsCheck: [] }, [])).toBe(true);
    expect(
      isWeekEmpty(
        { deadlines: [deadline('d1', '2026-03-04', '10:00')], changes: [], needsCheck: [] },
        [],
      ),
    ).toBe(false);
    expect(
      isWeekEmpty(
        {
          deadlines: [],
          changes: [deadline('c1', '2026-03-04', '10:00', '변경')],
          needsCheck: [],
        },
        [],
      ),
    ).toBe(false);
    expect(
      isWeekEmpty(
        {
          deadlines: [],
          changes: [],
          needsCheck: [deadline('n1', '2026-03-04', '10:00', '확인 필요')],
        },
        [],
      ),
    ).toBe(false);
  });
});

describe('reminderSubLine', () => {
  it('trigger에 따른 보조 줄 문구를 돌려준다', () => {
    expect(reminderSubLine('once')).toBe('내 알림');
    expect(reminderSubLine('recurring')).toBe('내 알림 · 반복');
    expect(reminderSubLine('event')).toBe('내 알림 · 마감 전');
  });
});
