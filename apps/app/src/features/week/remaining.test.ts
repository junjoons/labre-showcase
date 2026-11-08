import { describe, expect, it } from 'vitest';
import type { DeadlineItem } from '../../data';
import type { WeekView } from '../../data';
import { headerSubtitle, isRemaining, summarize, weekSummary } from './remaining';

const item = (id: string, ymd: string, time: string): DeadlineItem => ({
  id,
  title: id,
  ymd,
  time,
  source: 'LMS',
  tag: '일반',
  todo: '',
  why: '',
  originalUrl: '',
  confidence: 1,
});

// 2026-03-04(수) 오후 11시(서울) = 14:00Z
const NOW = new Date('2026-03-04T14:00:00Z');

describe('남은 마감', () => {
  it('지금 이후 마감만 남은 것이다(같은 시각은 남음)', () => {
    expect(isRemaining(item('a', '2026-03-04', '22:59'), NOW)).toBe(false);
    expect(isRemaining(item('b', '2026-03-04', '23:00'), NOW)).toBe(true);
    expect(isRemaining(item('c', '2026-03-05', '00:01'), NOW)).toBe(true);
  });

  it('지난 마감은 세지 않고 내일은 서울 날짜로 센다', () => {
    const items = [
      item('past', '2026-03-03', '23:59'),
      item('today-past', '2026-03-04', '18:00'),
      item('today-left', '2026-03-04', '23:59'),
      item('tmrw1', '2026-03-05', '09:00'),
      item('tmrw2', '2026-03-05', '23:59'),
      item('later', '2026-03-06', '17:00'),
    ];
    expect(summarize(items, NOW)).toEqual({ remaining: 4, tomorrow: 2 });
  });

  it('UTC로는 같은 날이어도 서울 날짜 경계로 내일을 가른다', () => {
    // 서울 3/4 23:59 = 3/4 14:59Z, 서울 3/5 00:00 = 3/4 15:00Z
    const now = new Date('2026-03-04T14:59:00Z');
    const items = [item('x', '2026-03-04', '23:59'), item('y', '2026-03-05', '00:00')];
    expect(summarize(items, now)).toEqual({ remaining: 2, tomorrow: 1 });
    // 서울 3/5 00:00 이후면 어제 것은 지남, 내일은 3/6
    const after = new Date('2026-03-04T15:00:00Z');
    expect(summarize([...items, item('z', '2026-03-06', '10:00')], after)).toEqual({
      remaining: 2,
      tomorrow: 1,
    });
  });

  it('부제는 0인 부분을 숨기고 둘 다 0이면 줄을 숨긴다', () => {
    expect(headerSubtitle({ remaining: 3, tomorrow: 1 })).toBe('이번 주 마감 3건 · 내일 1건');
    expect(headerSubtitle({ remaining: 2, tomorrow: 0 })).toBe('이번 주 마감 2건');
    expect(headerSubtitle({ remaining: 0, tomorrow: 1 })).toBe('내일 1건');
    expect(headerSubtitle({ remaining: 0, tomorrow: 0 })).toBeNull();
  });

  it('일요일이면 내일은 다음 주 데이터에서 센다', async () => {
    // 2026-03-08(일) 서울 낮 12시
    const sun = new Date('2026-03-08T03:00:00Z');
    const weeks: Record<string, DeadlineItem[]> = {
      '2026-03-02': [item('w1', '2026-03-08', '23:59')],
      '2026-03-09': [item('n1', '2026-03-09', '10:00'), item('n2', '2026-03-10', '10:00')],
    };
    const getWeek = async (start = '2026-03-02'): Promise<WeekView> => ({
      start,
      deadlines: weeks[start] ?? [],
      changes: [],
      needsCheck: [],
    });
    expect(await weekSummary(getWeek, sun)).toEqual({ remaining: 1, tomorrow: 1 });
    expect(await weekSummary(getWeek, NOW)).toEqual({ remaining: 1, tomorrow: 0 });
  });
});
