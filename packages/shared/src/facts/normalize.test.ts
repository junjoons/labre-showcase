import { describe, expect, it } from 'vitest';
import { derivesFrom, normalizeDate, normalizeTimeOfDay } from './normalize';

const at = (iso: string) => Date.parse(iso);
// 2026-12-04 금요일 정오(서울)
const NOW = at('2026-12-04T12:00:00+09:00');

describe('normalizeTimeOfDay', () => {
  it.each([
    ['점심쯤 알려줘', '12:00', '점심'],
    ['점심에', '12:00', '점심'],
    ['아침에 알려줘', '08:00', '아침'],
    ['저녁쯤', '18:00', '저녁'],
    ['저녁 8시로 맞춰 줘', '20:00', '저녁 8시'],
    ['오후 3시', '15:00', '오후 3시'],
    ['밤 11시', '23:00', '밤 11시'],
    ['밤 12시', '00:00', '밤 12시'],
    ['오전 12시', '00:00', '오전 12시'],
    ['새벽 3시', '03:00', '새벽 3시'],
    ['15:30', '15:30', '15:30'],
    ['3:30', null, null],
    ['07:05', '07:05', '07:05'],
    ['19시', '19:00', '19시'],
    ['9시 반', '09:30', '9시 반'],
    ['오후 2시 15분', '14:15', '오후 2시 15분'],
    ['7시 10분', '07:10', '7시 10분'],
    ['12시', '12:00', '12시'],
    ['정오', '12:00', '정오'],
    ['자정', '00:00', '자정'],
    ['점심 1시', '13:00', '점심 1시'],
  ])('%s', (text, hhmm, matched) => {
    const r = normalizeTimeOfDay(text);
    if (hhmm === null) expect(r).toBeNull();
    else expect(r).toEqual({ hhmm, matched });
  });

  it('애매하면 null(추측하지 않음)', () => {
    for (const t of [
      '3시',
      '5시 반',
      '1시에',
      '',
      '알려줘',
      '25시',
      '오후 13시',
      '오전 15시',
      '12:60',
    ]) {
      expect(normalizeTimeOfDay(t)).toBeNull();
    }
  });

  it('한글 숫자는 지원하지 않아 null', () => {
    expect(normalizeTimeOfDay('세 시')).toBeNull();
    expect(normalizeTimeOfDay('저녁 세 시에')).toBeNull();
    expect(normalizeTimeOfDay('오후 두시')).toBeNull();
  });

  it('같은 입력 같은 결과', () => {
    expect(normalizeTimeOfDay('저녁 8시')).toEqual(normalizeTimeOfDay('저녁 8시'));
  });
});

describe('normalizeDate', () => {
  it('오늘·내일·모레·글피', () => {
    expect(normalizeDate('오늘까지', NOW)).toEqual({ ymd: '2026-12-04', matched: '오늘' });
    expect(normalizeDate('내일 제출', NOW)?.ymd).toBe('2026-12-05');
    expect(normalizeDate('모레', NOW)?.ymd).toBe('2026-12-06');
    expect(normalizeDate('글피', NOW)?.ymd).toBe('2026-12-07');
  });

  it('이번 주·다음 주 요일(주는 월요일 시작)', () => {
    expect(normalizeDate('이번 주 금요일', NOW)).toEqual({
      ymd: '2026-12-04',
      matched: '이번 주 금요일',
    });
    expect(normalizeDate('다음 주 월요일까지', NOW)?.ymd).toBe('2026-12-07');
    expect(normalizeDate('다음주 화', NOW)?.ymd).toBe('2026-12-08');
  });

  it('M월 D일은 올해, 지났으면 past', () => {
    expect(normalizeDate('12월 20일까지', NOW)).toEqual({
      ymd: '2026-12-20',
      matched: '12월 20일',
    });
    expect(normalizeDate('3월 5일', NOW)).toEqual({
      ymd: '2026-03-05',
      matched: '3월 5일',
      past: true,
    });
    expect(normalizeDate('12월 4일', NOW)?.past).toBeUndefined();
  });

  it('달 없는 D일·없는 날짜·모르는 말은 null', () => {
    expect(normalizeDate('5일까지', NOW)).toBeNull();
    expect(normalizeDate('2월 30일', NOW)).toBeNull();
    expect(normalizeDate('13월 1일', NOW)).toBeNull();
    expect(normalizeDate('언젠가', NOW)).toBeNull();
    expect(normalizeDate('', NOW)).toBeNull();
  });

  it('시계가 바뀌면 결과가 바뀐다(자정·월말·연말 경계)', () => {
    // 서울 자정 직전·직후
    expect(normalizeDate('오늘', at('2026-12-04T23:59:59+09:00'))?.ymd).toBe('2026-12-04');
    expect(normalizeDate('오늘', at('2026-12-05T00:00:00+09:00'))?.ymd).toBe('2026-12-05');
    // UTC로는 아직 전날이어도 서울은 다음 날
    expect(normalizeDate('내일', at('2026-12-04T15:30:00Z'))?.ymd).toBe('2026-12-06');
    // 월말·연말
    expect(normalizeDate('내일', at('2026-11-30T10:00:00+09:00'))?.ymd).toBe('2026-12-01');
    expect(normalizeDate('모레', at('2026-12-31T10:00:00+09:00'))?.ymd).toBe('2027-01-02');
    // 연말에 12월 31일, 새해에는 지난 날
    expect(normalizeDate('12월 31일', at('2026-12-31T23:00:00+09:00'))?.past).toBeUndefined();
    expect(normalizeDate('12월 31일', at('2027-01-01T00:00:00+09:00'))).toEqual({
      ymd: '2027-12-31',
      matched: '12월 31일',
    });
  });

  it('"11월 30일 자정" 같은 경계: 날짜는 그 날, 시각은 따로 00:00', () => {
    const now = at('2026-11-20T10:00:00+09:00');
    expect(normalizeDate('11월 30일 자정까지', now)?.ymd).toBe('2026-11-30');
    expect(normalizeTimeOfDay('11월 30일 자정까지')?.hhmm).toBe('00:00');
  });
});

describe('derivesFrom', () => {
  it('시각: 인용에서 계산한 값과 같을 때만', () => {
    expect(derivesFrom('알림은 늘 점심쯤', '12:00', 'reminder.time_pref')).toBe(true);
    expect(derivesFrom('알림은 늘 점심쯤', '13:00', 'reminder.time_pref')).toBe(false);
    expect(derivesFrom('알림은 늘 3시', '15:00', 'reminder.time_pref')).toBe(false);
  });

  it('날짜: nowMs가 있어야 하고 같을 때만', () => {
    expect(derivesFrom('내일까지', '2026-12-05', 'deadline.student', NOW)).toBe(true);
    expect(derivesFrom('내일까지', '2026-12-06', 'deadline.student', NOW)).toBe(false);
    expect(derivesFrom('내일까지', '2026-12-05', 'deadline.student')).toBe(false);
  });

  it('그 밖 칸은 false', () => {
    expect(derivesFrom('점심', '12:00', 'channel.pref')).toBe(false);
  });
});
