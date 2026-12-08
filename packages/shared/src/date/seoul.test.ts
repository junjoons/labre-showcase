import { describe, expect, it, vi } from 'vitest';
import { dDay, formatDay, isQuietHour, semesterStart, seoulYmd, weekStart } from './seoul';

describe('seoul date', () => {
  it('UTC 입력을 서울 날짜로 변환 (자정 경계)', () => {
    expect(seoulYmd(new Date('2026-03-04T14:59:59Z'))).toBe('2026-03-04');
    expect(seoulYmd(new Date('2026-03-04T15:00:00Z'))).toBe('2026-03-05');
  });
  it('월말 경계', () => {
    expect(seoulYmd(new Date('2026-02-28T15:00:00Z'))).toBe('2026-03-01');
    expect(dDay('2026-03-01', new Date('2026-02-28T14:00:00Z'))).toBe(1);
  });
  it('D-day', () => {
    const now = new Date('2026-03-03T15:30:00Z'); // 서울 3/4 00:30
    expect(dDay('2026-03-04', now)).toBe(0);
    expect(dDay('2026-03-05', now)).toBe(1);
    expect(dDay('2026-03-03', now)).toBe(-1);
  });
  it('표기', () => {
    const now = new Date('2026-03-03T20:00:00Z'); // 서울 3/4 수
    expect(formatDay('2026-03-05', now)).toBe('내일 · 3월 5일 목요일');
    expect(formatDay('2026-03-06', now)).toBe('3/6(금)');
    expect(formatDay('2026-03-05', now, 'short')).toBe('3/5(목)');
  });
  it('주 시작은 월요일', () => {
    expect(weekStart(new Date('2026-03-04T03:00:00Z'))).toBe('2026-03-02');
    expect(weekStart(new Date('2026-03-08T14:00:00Z'))).toBe('2026-03-02'); // 일 23:00
    expect(weekStart(new Date('2026-03-08T15:00:00Z'))).toBe('2026-03-09'); // 월 00:00
    expect(weekStart(new Date('2026-03-02T00:00:00Z'))).toBe('2026-03-02');
  });
  it('조용한 시간 21:00~08:00', () => {
    expect(isQuietHour(new Date('2026-03-04T11:59:00Z'))).toBe(false); // 20:59
    expect(isQuietHour(new Date('2026-03-04T12:00:00Z'))).toBe(true); // 21:00
    expect(isQuietHour(new Date('2026-03-03T22:59:00Z'))).toBe(true); // 07:59
    expect(isQuietHour(new Date('2026-03-03T23:00:00Z'))).toBe(false); // 08:00
  });
  it('학기 시작일(semesterStart) 경계: 3~8월은 3/1, 9~12월은 9/1, 1~2월은 앞 해 9/1', () => {
    // 2월 28일 23:59 서울 → 앞 해 9월 1일
    expect(semesterStart(new Date('2026-02-28T14:59:59Z'))).toBe('2025-09-01');
    // 3월 1일 00:00 서울 → 그 해 3월 1일
    expect(semesterStart(new Date('2026-02-28T15:00:00Z'))).toBe('2026-03-01');
    // 8월 31일 23:59 서울 → 그 해 3월 1일
    expect(semesterStart(new Date('2026-08-31T14:59:59Z'))).toBe('2026-03-01');
    // 9월 1일 00:00 서울 → 그 해 9월 1일
    expect(semesterStart(new Date('2026-08-31T15:00:00Z'))).toBe('2026-09-01');
    // 12월 31일 23:59 서울 → 그 해 9월 1일
    expect(semesterStart(new Date('2026-12-31T14:59:59Z'))).toBe('2026-09-01');
    // 1월 1일 00:00 서울 → 앞 해 9월 1일
    expect(semesterStart(new Date('2026-12-31T15:00:00Z'))).toBe('2026-09-01');
    // 윤년 2월 29일 23:59 서울 → 앞 해 9월 1일
    expect(semesterStart(new Date('2028-02-29T14:59:59Z'))).toBe('2027-09-01');
  });
  it('시스템 TZ와 무관', () => {
    for (const tz of ['UTC', 'America/Los_Angeles', 'Asia/Tokyo']) {
      vi.stubEnv('TZ', tz);
      expect(seoulYmd(new Date('2026-03-04T15:00:00Z'))).toBe('2026-03-05');
      expect(isQuietHour(new Date('2026-03-04T12:00:00Z'))).toBe(true);
      expect(semesterStart(new Date('2026-02-28T15:00:00Z'))).toBe('2026-03-01');
      expect(semesterStart(new Date('2026-12-31T15:00:00Z'))).toBe('2026-09-01');
    }
    vi.unstubAllEnvs();
  });
});
