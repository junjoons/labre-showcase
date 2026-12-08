import { describe, expect, it } from 'vitest';
import { RANGE_WORDS, checkedYmd, findPeriod, periodFromDates, resolvePeriod } from './range';

// 2026-11-08 일요일 12:00 서울. 주는 월요일에 시작한다
const SUN = new Date('2026-11-08T03:00:00Z');
// 2026-11-04 수요일 23:30 서울(UTC로는 아직 14:30이라 시스템 TZ를 쓰면 틀린다)
const WED_NIGHT = new Date('2026-11-04T14:30:00Z');

describe('마감 질문의 기간(Asia/Seoul, D-54)', () => {
  it.each([
    ['[실사용 대화 가림]', '오늘', '2026-11-08', '2026-11-08'],
    ['오늘 마감 뭐 있어?', '오늘', '2026-11-08', '2026-11-08'],
    ['내일까지 낼 거 있어?', '내일까지', '2026-11-08', '2026-11-09'],
    ['내일 낼 거 있어?', '내일', '2026-11-09', '2026-11-09'],
    ['이번 주 마감 알려줘', '이번 주', '2026-11-08', '2026-11-08'],
    ['다음 주 마감은?', '다음 주', '2026-11-09', '2026-11-15'],
    ['다음주에 할 일', '다음 주', '2026-11-09', '2026-11-15'],
    ['11/23 마감 있어?', '11월 23일', '2026-11-23', '2026-11-23'],
    ['11월 23일에 뭐 제출해?', '11월 23일', '2026-11-23', '2026-11-23'],
    ['23일 마감 있나', '11월 23일', '2026-11-23', '2026-11-23'],
    ['다음 주 화요일 마감', '다음 주 화요일', '2026-11-10', '2026-11-10'],
    ['마감 뭐 있어?', '이번 주', '2026-11-08', '2026-11-08'],
  ])('%s → %s', (text, label, from, to) => {
    expect(resolvePeriod(text, SUN)).toEqual({ label, from, to });
  });

  it('이번 주는 오늘부터 일요일까지다', () => {
    expect(resolvePeriod('이번 주 마감', WED_NIGHT)).toEqual({
      label: '이번 주',
      from: '2026-11-04',
      to: '2026-11-08',
    });
    // 서울 자정을 넘기면 다음 날이 오늘이다
    expect(resolvePeriod('오늘 마감', new Date('2026-11-04T15:10:00Z'))).toMatchObject({
      from: '2026-11-05',
    });
  });

  it('날짜가 이미 많이 지났으면 다음 해로 보고, 이번 달에 없는 날은 다음 달로 본다', () => {
    const dec = new Date('2026-12-20T03:00:00Z');
    expect(resolvePeriod('1/5 마감', dec)).toMatchObject({ from: '2027-01-05' });
    expect(resolvePeriod('3일 마감', dec)).toMatchObject({ from: '2027-01-03' });
  });

  it('말이 안 되는 날짜(2/31)는 기본 기간으로 돌아간다', () => {
    expect(resolvePeriod('2/31 마감', SUN).label).toBe('이번 주');
  });
});

// 2026-11-09 월요일 00:43 서울
const MON_EARLY = new Date('2026-11-08T15:43:00Z');

describe('기간 뜻(D-55)', () => {
  it('"X까지"는 오늘부터 X까지다. "오늘까지"는 오늘이다', () => {
    expect(resolvePeriod('내일까지 해야하는 과제나 영상 있나?', SUN)).toEqual({
      label: '내일까지',
      from: '2026-11-08',
      to: '2026-11-09',
    });
    expect(resolvePeriod('금요일까지 낼 거', SUN)).toEqual({
      label: '금요일까지',
      from: '2026-11-08',
      to: '2026-11-13',
    });
    expect(resolvePeriod('오늘까지 해야 하는 거', SUN)).toEqual({
      label: '오늘',
      from: '2026-11-08',
      to: '2026-11-08',
    });
  });

  it('00:00~04:59의 "내일"은 모호해서 달력상 오늘을 같이 넣는다', () => {
    expect(resolvePeriod('내일까지 해야하는 과제나 영상 있나?', MON_EARLY)).toEqual({
      label: '내일까지',
      from: '2026-11-09',
      to: '2026-11-10',
    });
    expect(resolvePeriod('내일 마감 있어?', MON_EARLY)).toEqual({
      label: '오늘·내일',
      from: '2026-11-09',
      to: '2026-11-10',
    });
    expect(resolvePeriod('오늘 마감 있어?', MON_EARLY)).toMatchObject({
      from: '2026-11-09',
      to: '2026-11-09',
    });
    // 05:00부터는 보통 뜻이다
    expect(resolvePeriod('내일 마감 있어?', new Date('2026-11-08T20:00:00Z'))).toEqual({
      label: '내일',
      from: '2026-11-10',
      to: '2026-11-10',
    });
  });

  it('기간 말이 없으면 findPeriod는 null이다(이전 기간을 쓸지 호출자가 정한다)', () => {
    expect(findPeriod('[실사용 대화 가림]', SUN)).toBeNull();
    expect(findPeriod('[실사용 대화 가림]', SUN)).toBeNull();
    expect(findPeriod('다음 주', SUN)).toMatchObject({ label: '다음 주' });
    expect(findPeriod('이번 주', SUN)).toMatchObject({ label: '이번 주' });
  });
});

describe('이번 달·이번 학기(D-123)', () => {
  it('"이번 달"은 오늘부터 그달 말일까지다', () => {
    expect(findPeriod('이번 달', SUN)).toEqual({
      label: '이번 달',
      from: '2026-11-08',
      to: '2026-11-30',
    });
    expect(findPeriod('이번달 마감', new Date('2027-02-10T03:00:00Z'))).toMatchObject({
      to: '2027-02-28',
    });
  });

  it('"이번 학기"는 오늘부터 학기 끝(2·6·8·12월 말일, 기억 until end_of_semester와 같은 경계)까지다', () => {
    expect(findPeriod('이번 학기', SUN)).toEqual({
      label: '이번 학기',
      from: '2026-11-08',
      to: '2026-12-31',
    });
    expect(findPeriod('이번학기 남은 과제', new Date('2026-04-01T03:00:00Z'))).toMatchObject({
      to: '2026-06-30',
    });
  });

  it('날짜·요일·오늘 같은 더 좁은 말이 같이 있으면 그 말이 먼저다', () => {
    expect(findPeriod('이번 달 23일', SUN)).toMatchObject({ label: '11월 23일' });
    expect(findPeriod('이번 학기 중 내일', SUN)).toMatchObject({ label: '내일' });
  });

  it('알아듣는 기간 말 목록(RANGE_WORDS)은 하나하나 findPeriod가 읽는다', () => {
    for (const word of RANGE_WORDS) expect(findPeriod(word, SUN), word).not.toBeNull();
  });
});

describe('D-532 날짜로 준 기간', () => {
  const MON = new Date('2026-12-07T03:00:00Z');
  const SUN = new Date('2026-12-13T03:00:00Z');

  it('checkedYmd는 달력에 있는 YYYY-MM-DD만 받는다', () => {
    expect(checkedYmd('2026-12-07')).toBe('2026-12-07');
    for (const bad of ['2026-02-30', '2026-13-01', '12/07', '2026-12-7', ' 2026-12-07', '2026-12-07(월)', ''])
      expect(checkedYmd(bad)).toBeNull();
  });

  it('날짜는 그대로 쓰고 이름만 시계 기준 오늘·내일·이번 주·다음 주 구간일 때 붙인다', () => {
    expect(periodFromDates('2026-12-07', '2026-12-07', MON)).toEqual({ label: '오늘', from: '2026-12-07', to: '2026-12-07' });
    expect(periodFromDates('2026-12-08', '2026-12-08', MON).label).toBe('내일');
    expect(periodFromDates('2026-12-10', '2026-12-10', MON).label).toBe('12월 10일');
    expect(periodFromDates('2026-12-07', '2026-12-13', MON).label).toBe('이번 주');
    expect(periodFromDates('2026-12-14', '2026-12-20', MON).label).toBe('다음 주');
    expect(periodFromDates('2026-12-07', '2026-12-20', MON).label).toBe('12월 7일~12월 20일');
  });

  it('일요일에 이번 주 날짜를 줘도 오늘 하루로 줄이지 않는다', () => {
    expect(periodFromDates('2026-12-07', '2026-12-13', SUN)).toEqual({ label: '이번 주', from: '2026-12-07', to: '2026-12-13' });
  });
});
