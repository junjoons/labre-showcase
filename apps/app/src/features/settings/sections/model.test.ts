import { describe, expect, it } from 'vitest';
import { QUIET_HOURS, SOURCES, sourceStatus, subscriptionLine, themeAt, themeIndex } from './model';

describe('설정 모델', () => {
  it('화면 세그먼트 인덱스와 모드가 서로 변환된다', () => {
    expect(themeAt(themeIndex('dark'))).toBe('dark');
    expect(themeAt(0)).toBe('auto');
    expect(themeAt(9)).toBe('auto');
  });
  it('연결 상태 문구', () => {
    expect(sourceStatus(SOURCES[0]!, true)).toBe('연결됨 · 오늘 06:00 확인');
    expect(sourceStatus(SOURCES[1]!, false)).toBe('연결 안 됨');
  });
  it('구독 문구와 고정된 조용한 시간', () => {
    expect(subscriptionLine(false)).toBe('월 [금액 가림] · 다음 결제 4월 2일');
    expect(subscriptionLine(true)).toBe('해지됨 · 4월 1일까지 이용');
    expect(QUIET_HOURS).toBe('21:00 – 08:00 (고정)');
  });
});
