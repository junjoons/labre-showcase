import { describe, expect, it } from 'vitest';
import { resolveDay } from './relative';

// 2026-11-08 일요일 12:00 서울(평가 시계). 주는 월요일에 시작한다(weekStart와 같음)
const SUN = new Date('2026-11-08T03:00:00Z');
// 2026-11-04 수요일 23:30 서울. UTC로는 아직 14:30이라 시스템 TZ를 쓰면 틀린다
const WED_NIGHT = new Date('2026-11-04T14:30:00Z');

describe('상대 날짜 → 실제 날짜(Asia/Seoul, D-50)', () => {
  it.each([
    ['오늘', '오늘', '2026-11-08'],
    ['내일', '내일', '2026-11-09'],
    ['모레', '모레', '2026-11-10'],
    ['어제', '어제', '2026-11-07'],
    ['다음 주 화요일', '다음 주 화요일', '2026-11-10'],
    ['다음주 화', '다음 주 화요일', '2026-11-10'],
    ['이번 주 금요일', '이번 주 금요일', '2026-11-06'],
    ['지난주 월요일', '지난주 월요일', '2026-10-26'],
    ['다다음 주 월요일', '다다음 주 월요일', '2026-11-16'],
    ['화요일', '화요일', '2026-11-10'],
    ['일요일', '일요일', '2026-11-08'],
  ])('일요일 기준 %s → %s %s', (expr, label, ymd) => {
    expect(resolveDay(expr, SUN)).toEqual({ label, ymd });
  });

  it('서울 자정 경계: 수요일 밤의 내일은 목요일이다', () => {
    expect(resolveDay('내일', WED_NIGHT)).toEqual({ label: '내일', ymd: '2026-11-05' });
    expect(resolveDay('다음 주 화요일', WED_NIGHT)?.ymd).toBe('2026-11-10');
  });

  it('모르는 말은 null이다(모델이 지어낸 날짜를 받지 않는다)', () => {
    for (const expr of ['11월 10일', '크리스마스', '', '다음 달', '화요일 3시']) {
      expect(resolveDay(expr, SUN), expr).toBeNull();
    }
  });
});
