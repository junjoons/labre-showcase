import { describe, expect, it } from 'vitest';
import type { DeadlineItem, WeekView } from '../../data';
import { dayState, headline, isPad, padFixedAnswer, toggleSelect, weekColumns } from './padModel';

const item = (id: string, ymd: string): DeadlineItem => ({
  id,
  title: id,
  ymd,
  time: '23:59',
  source: 'LMS',
  tag: '일반',
  todo: '',
  why: '',
  originalUrl: 'https://example.com',
  confidence: 1,
});

const week: WeekView = {
  start: '2026-03-02',
  deadlines: [item('a', '2026-03-05'), item('b', '2026-03-06'), item('c', '2026-03-06')],
  changes: [item('x', '2026-03-25')],
  needsCheck: [item('y', '2026-03-10')],
};

describe('padModel', () => {
  it('폭 900 이상이면 패드', () => {
    expect(isPad(1180)).toBe(true);
    expect(isPad(390)).toBe(false);
  });

  it('월~금 5열로 나눈다', () => {
    const cols = weekColumns(week);
    expect(cols.map((c) => c.ymd)).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
    ]);
    expect(cols.map((c) => c.items.length)).toEqual([0, 0, 0, 1, 2]);
  });

  it('요일 상태', () => {
    expect([dayState(-1), dayState(0), dayState(2)]).toEqual(['past', 'today', 'future']);
  });

  it('선택 토글', () => {
    expect(toggleSelect(null, 'a')).toBe('a');
    expect(toggleSelect('a', 'a')).toBeNull();
    expect(toggleSelect('a', 'b')).toBe('b');
  });

  it('요약 줄', () => {
    expect(headline(week)).toBe('이번 주 마감 3건 · 바뀐 것 1 · 확인 필요 1');
  });

  it('고정 답변은 녹음·수업에만', () => {
    expect(padFixedAnswer('수업 녹음 중이야?')).toContain('회로이론');
    expect(padFixedAnswer('MT 언제야')).toBeNull();
  });
});
