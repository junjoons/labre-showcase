import { describe, expect, it } from 'vitest';
import {
  dateToSeoulLocal,
  formatRRule,
  nextOccurrence,
  occurrences,
  parseRRule,
  seoulLocalToDate,
} from './rrule';

const kst = (s: string) => new Date(`${s}+09:00`);
const locals = (dates: Date[]) => dates.map(dateToSeoulLocal);

describe('서울 벽시계 변환', () => {
  it('벽시계와 시각을 오간다(00:00, 23:59)', () => {
    expect(seoulLocalToDate('2026-11-10T00:00')).toEqual(kst('2026-11-10T00:00:00'));
    expect(seoulLocalToDate('2026-11-10T23:59')).toEqual(kst('2026-11-10T23:59:00'));
    expect(dateToSeoulLocal(new Date('2026-11-09T15:00:00Z'))).toBe('2026-11-10T00:00');
  });
  it('없는 날짜·시각은 null', () => {
    expect(seoulLocalToDate('2026-02-30T08:00')).toBeNull();
    expect(seoulLocalToDate('2026-11-10T24:00')).toBeNull();
    expect(seoulLocalToDate('2026-11-10 08:00')).toBeNull();
  });
});

describe('parseRRule 부분집합', () => {
  it('받는 모양은 다시 쓰면 같다', () => {
    for (const s of [
      'FREQ=DAILY',
      'FREQ=WEEKLY;BYDAY=MO,WE',
      'FREQ=MONTHLY;BYMONTHDAY=31',
      'FREQ=MONTHLY;BYMONTHDAY=-1',
      'FREQ=DAILY;COUNT=5',
      'FREQ=WEEKLY;BYDAY=MO;UNTIL=20261231T145959Z',
    ]) {
      const rule = parseRRule(s);
      expect(rule, s).not.toBeNull();
      expect(formatRRule(rule!)).toBe(s);
    }
  });
  it('부분집합 밖은 받지 않는다', () => {
    for (const s of [
      '',
      'FREQ=YEARLY',
      'FREQ=HOURLY',
      'DTSTART=20261110T000000Z;FREQ=DAILY',
      'FREQ=DAILY;INTERVAL=2',
      'FREQ=MONTHLY;BYDAY=1MO',
      'FREQ=WEEKLY;BYDAY=XX',
      'FREQ=DAILY;COUNT=0',
      'FREQ=DAILY;COUNT=3;UNTIL=20261231T000000Z',
      'FREQ=DAILY;FREQ=DAILY',
      'FREQ=MONTHLY;BYMONTHDAY=32',
      'FREQ=MONTHLY;BYMONTHDAY=-2',
      'FREQ=DAILY;UNTIL=2026-12-31',
    ]) {
      expect(parseRRule(s), s).toBeNull();
    }
  });
});

describe('occurrences', () => {
  it('매일: after 다음 회차부터', () => {
    const rule = parseRRule('FREQ=DAILY')!;
    expect(
      locals(
        occurrences(rule, '2026-11-09T08:00', { after: kst('2026-11-09T09:00:00'), limit: 3 }),
      ),
    ).toEqual(['2026-11-10T08:00', '2026-11-11T08:00', '2026-11-12T08:00']);
  });
  it('매주 월·수', () => {
    const rule = parseRRule('FREQ=WEEKLY;BYDAY=MO,WE')!;
    // 2026-11-09는 월요일
    expect(locals(occurrences(rule, '2026-11-09T09:00', { limit: 3 }))).toEqual([
      '2026-11-09T09:00',
      '2026-11-11T09:00',
      '2026-11-16T09:00',
    ]);
  });
  it('매월 31일은 31일이 없는 달을 건너뛰고, 말일(-1)은 그달 마지막 날', () => {
    const d31 = parseRRule('FREQ=MONTHLY;BYMONTHDAY=31')!;
    expect(locals(occurrences(d31, '2027-01-31T08:00', { limit: 3 }))).toEqual([
      '2027-01-31T08:00',
      '2027-03-31T08:00',
      '2027-05-31T08:00',
    ]);
    const last = parseRRule('FREQ=MONTHLY;BYMONTHDAY=-1')!;
    expect(locals(occurrences(last, '2027-01-31T08:00', { limit: 3 }))).toEqual([
      '2027-01-31T08:00',
      '2027-02-28T08:00',
      '2027-03-31T08:00',
    ]);
  });
  it('COUNT는 dtstart부터 세고 after와 무관하게 끝난다', () => {
    const rule = parseRRule('FREQ=DAILY;COUNT=3')!;
    expect(locals(occurrences(rule, '2026-11-09T08:00', { limit: 10 }))).toHaveLength(3);
    expect(nextOccurrence(rule, '2026-11-09T08:00', kst('2026-11-11T08:00:00'))).toBeNull();
    expect(
      dateToSeoulLocal(nextOccurrence(rule, '2026-11-09T08:00', kst('2026-11-10T07:00:00'))!),
    ).toBe('2026-11-10T08:00');
  });
  it('UNTIL 뒤 회차는 없다', () => {
    const rule = parseRRule('FREQ=DAILY;UNTIL=20261110T145959Z')!;
    expect(locals(occurrences(rule, '2026-11-09T23:59', { limit: 5 }))).toEqual([
      '2026-11-09T23:59',
      '2026-11-10T23:59',
    ]);
  });
  it('00:00 회차는 그날 자정(전날 15:00 UTC)이다', () => {
    const rule = parseRRule('FREQ=DAILY')!;
    expect(occurrences(rule, '2026-11-10T00:00')[0]).toEqual(new Date('2026-11-09T15:00:00Z'));
  });
  it('틀린 dtstart는 빈 배열', () => {
    expect(occurrences(parseRRule('FREQ=DAILY')!, '2026-13-01T08:00')).toEqual([]);
  });
});
