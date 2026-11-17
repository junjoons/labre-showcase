import { describe, expect, it } from 'vitest';
import { deadlineColumn, deadlineColumnWidth } from './deadlineColumn';

// 서울 2026-03-04 12:00
const now = new Date('2026-03-04T03:00:00Z');

describe('deadlineColumn(오른쪽 열: 시각 + D-day 칩 한 줄)', () => {
  it('시각과 D-day 칩 라벨, D-0·D-1은 채움(dday), 그 이상은 회색(fill)', () => {
    expect(deadlineColumn({ ymd: '2026-03-04', time: '23:59' }, now)).toEqual({
      time: '23:59',
      chip: { label: 'D-0', tone: 'dday' },
    });
    expect(deadlineColumn({ ymd: '2026-03-05', time: '23:59' }, now).chip).toEqual({
      label: 'D-1',
      tone: 'dday',
    });
    expect(deadlineColumn({ ymd: '2026-03-06', time: '17:00' }, now).chip).toEqual({
      label: 'D-2',
      tone: 'fill',
    });
  });
  it('시각 미정(timeUnknown)이면 시각 칸이 비고 D-day 칩만 남는다', () => {
    expect(deadlineColumn({ ymd: '2026-03-05', time: '23:59', timeUnknown: true }, now)).toEqual({
      time: '',
      chip: { label: 'D-1', tone: 'dday' },
    });
  });
  it('지난 마감은 D--n 대신 "마감 지남"', () => {
    expect(deadlineColumn({ ymd: '2026-03-03', time: '09:00' }, now).chip.label).toBe('마감 지남');
  });
  it('열 폭은 고정이고 글자가 커지면 같이 커진다(상한 있음)', () => {
    expect(deadlineColumnWidth(1)).toBe(deadlineColumnWidth(0.8));
    expect(deadlineColumnWidth(1.3)).toBeGreaterThan(deadlineColumnWidth(1));
    expect(deadlineColumnWidth(3)).toBe(deadlineColumnWidth(1.5));
  });
});
