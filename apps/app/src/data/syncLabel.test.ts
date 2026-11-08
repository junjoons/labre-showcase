import { describe, expect, it } from 'vitest';
import { latestIso, syncLabel, syncTime } from './syncLabel';

// 서울 2026-03-04 12:00
const NOW = new Date('2026-03-04T03:00:00Z');

describe('syncTime', () => {
  it('확인 접미사 없이 시각만', () => {
    expect(syncTime('2026-03-03T21:00:00Z', NOW)).toBe('오늘 06:00');
    expect(syncTime('2026-03-03T13:30:00Z', NOW)).toBe('어제 22:30');
    expect(syncTime(null, NOW)).toBeNull();
  });
});

describe('syncLabel', () => {
  it('오늘이면 "오늘 HH:mm 확인"(서울 시각)', () => {
    expect(syncLabel('2026-03-03T21:00:00Z', NOW)).toBe('오늘 06:00 확인');
    expect(syncLabel('2026-03-04T02:10:00.123456+00:00', NOW)).toBe('오늘 11:10 확인');
  });
  it('어제면 "어제 HH:mm 확인"', () => {
    expect(syncLabel('2026-03-03T13:30:00Z', NOW)).toBe('어제 22:30 확인');
  });
  it('그 전이면 날짜를 쓴다', () => {
    expect(syncLabel('2026-03-01T21:00:00Z', NOW)).toBe('3월 2일 06:00 확인');
  });
  it('데이터가 없거나 읽을 수 없으면 null이라 줄을 숨긴다', () => {
    expect(syncLabel(null, NOW)).toBeNull();
    expect(syncLabel(undefined, NOW)).toBeNull();
    expect(syncLabel('', NOW)).toBeNull();
    expect(syncLabel('아무거나', NOW)).toBeNull();
  });
  it('미래 시각은 시계 어긋남이라 오늘로 본다', () => {
    expect(syncLabel('2026-03-04T04:00:00Z', NOW)).toBe('오늘 13:00 확인');
  });
});

describe('latestIso', () => {
  it('가장 늦은 시각을 고른다', () => {
    expect(latestIso(['2026-03-01T00:00:00Z', null, '2026-03-03T00:00:00Z', undefined])).toBe(
      '2026-03-03T00:00:00Z',
    );
  });
  it('하나도 없으면 null', () => {
    expect(latestIso([null, undefined, '쓰레기'])).toBeNull();
    expect(latestIso([])).toBeNull();
  });
});
