import { describe, expect, it, vi } from 'vitest';
import {
  collectScheduleReminders,
  isValidYmd,
  overlappingMondays,
  seoulRangeBounds,
} from './scheduleRange';
import type { WeekReminder } from './types';

const rem = (id: string, ymd: string, time: string, seq = 1): WeekReminder => ({
  id,
  routineId: `r-${seq}`,
  seq,
  title: id,
  ymd,
  time,
  at: new Date(`${ymd}T${time}:00+09:00`).toISOString(),
  trigger: 'once',
  past: false,
});

describe('scheduleRange', () => {
  it('isValidYmd는 실제 날짜만 허용한다', () => {
    expect(isValidYmd('2026-03-01')).toBe(true);
    expect(isValidYmd('2028-02-29')).toBe(true);
    expect(isValidYmd('2026-02-29')).toBe(false);
    expect(isValidYmd('2026-3-1')).toBe(false);
    expect(isValidYmd('')).toBe(false);
  });

  it('seoulRangeBounds는 서울 기준 양 끝 포함 범위를 UTC 반열린 구간으로 바꾼다', () => {
    expect(seoulRangeBounds('2026-03-02', '2026-03-08')).toEqual({
      fromIso: '2026-03-01T15:00:00.000Z',
      toExclusiveIso: '2026-03-08T15:00:00.000Z',
    });
    // 하루 범위
    expect(seoulRangeBounds('2026-03-05', '2026-03-05')).toEqual({
      fromIso: '2026-03-04T15:00:00.000Z',
      toExclusiveIso: '2026-03-05T15:00:00.000Z',
    });
    // 역전·잘못된 날짜는 null
    expect(seoulRangeBounds('2026-03-10', '2026-03-05')).toBeNull();
    expect(seoulRangeBounds('bad', '2026-03-05')).toBeNull();
  });

  it('overlappingMondays는 범위가 걸치는 월요일을 모두 구한다', () => {
    // 같은 주 안
    expect(overlappingMondays('2026-03-03', '2026-03-06')).toEqual(['2026-03-02']);
    // 일요일~월요일 경계 걸침
    expect(overlappingMondays('2026-03-08', '2026-03-09')).toEqual(['2026-03-02', '2026-03-09']);
    // 한 달(일요일 시작, 화요일 끝)
    expect(overlappingMondays('2026-03-01', '2026-03-31')).toEqual([
      '2026-02-23',
      '2026-03-02',
      '2026-03-09',
      '2026-03-16',
      '2026-03-23',
      '2026-03-30',
    ]);
    // 연도 경계
    expect(overlappingMondays('2026-12-30', '2027-01-05')).toEqual(['2026-12-28', '2027-01-04']);
    // 역전 범위
    expect(overlappingMondays('2026-03-10', '2026-03-02')).toEqual([]);
  });

  it('collectScheduleReminders는 월요일마다 불러 합치고 범위 밖은 자른다', async () => {
    const called: string[] = [];
    const fetchWeek = vi.fn(async (monday: string): Promise<WeekReminder[]> => {
      called.push(monday);
      if (monday === '2026-03-02') {
        return [
          rem('before', '2026-03-05', '09:00', 1),
          rem('in-1', '2026-03-06', '18:00', 2),
          rem('in-2', '2026-03-08', '21:00', 1),
        ];
      }
      if (monday === '2026-03-09') {
        return [
          rem('in-3', '2026-03-09', '09:00', 1),
          rem('in-4', '2026-03-10', '12:00', 2),
          rem('after', '2026-03-11', '09:00', 1),
        ];
      }
      return [];
    });

    const out = await collectScheduleReminders('2026-03-06', '2026-03-10', fetchWeek);
    expect(called).toEqual(['2026-03-02', '2026-03-09']);
    expect(out.map((r) => r.id)).toEqual(['in-1', 'in-2', 'in-3', 'in-4']);
  });

  it('collectScheduleReminders는 일부 주가 실패해도 나머지 주를 돌려준다', async () => {
    const fetchWeek = vi.fn(async (monday: string): Promise<WeekReminder[]> => {
      if (monday === '2026-03-09') throw new Error('network error');
      return [rem('ok', '2026-03-08', '10:00', 1)];
    });

    const out = await collectScheduleReminders('2026-03-07', '2026-03-11', fetchWeek);
    expect(out.map((r) => r.id)).toEqual(['ok']);
  });
});
