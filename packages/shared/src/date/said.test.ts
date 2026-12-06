import { describe, expect, it } from 'vitest';
import { RANGE_WORDS } from './range';
import { resolveSaid, type SaidItem } from './said';

// 기준 시각: 2026-12-05 토요일 10:00 서울 (AC3 기준 예시)
const SAT = new Date('2026-12-05T01:00:00Z');
// 2026-12-04 금요일 12:00 서울 (normalize.test.ts 기준)
const FRI = new Date('2026-12-04T03:00:00Z');
// 2026-12-04 금요일 10:00 서울 (push-required.test.ts posted 기준)
const FRI_POSTED = new Date('2026-12-04T01:00:00Z');
// 2026-11-08 일요일 12:00 서울 (relative.test.ts·range.test.ts 기준)
const SUN = new Date('2026-11-08T03:00:00Z');
// 2026-11-04 수요일 23:30 서울 (UTC로는 아직 14:30)
const WED_NIGHT = new Date('2026-11-04T14:30:00Z');
// 2026-11-09 월요일 12:00 서울 (resolver.test.ts 기준)
const MON = new Date('2026-11-09T03:00:00Z');
// 2026-11-09 월요일 00:43 서울 (range.test.ts 새벽 경계)
const MON_EARLY = new Date('2026-11-08T15:43:00Z');
// 2026-12-20 일요일 12:00 서울 (연말 경계)
const DEC20 = new Date('2026-12-20T03:00:00Z');

function assertSpans(text: string, items: SaidItem[]) {
  for (let i = 0; i < items.length; i++) {
    const cur = items[i]!;
    expect(text.slice(cur.start, cur.end), `${text}[${cur.start}:${cur.end}]`).toBe(cur.phrase);
    if (i > 0) {
      expect(cur.start).toBeGreaterThanOrEqual(items[i - 1]!.end);
    }
  }
}

describe('resolveSaid — 읽어야 하는 꼴 (AC3, 기준: 2026-12-05 토 오전 서울)', () => {
  describe('① 요일 (단독·주 접두·줄임말·조사·같은 요일 모호)', () => {
    it.each([
      ['금요일', '금요일', '2026-12-11'],
      ['금욜', '금욜', '2026-12-11'],
      ['이번 주 금요일', '이번 주 금요일', '2026-12-04'],
      ['다음 주 월요일', '다음 주 월요일', '2026-12-07'],
      ['금요일까지', '금요일', '2026-12-11'],
      ['수요일에', '수요일', '2026-12-09'],
      ['목요일부터', '목요일', '2026-12-10'],
      ['금요일쯤', '금요일', '2026-12-11'],
      ['일요일', '일요일', '2026-12-06'],
      ['이번 주 토요일', '이번 주 토요일', '2026-12-05'],
      ['다음 주 토요일', '다음 주 토요일', '2026-12-12'],
      ['차주 화요일', '차주 화요일', '2026-12-08'],
      ['담주 수요일', '담주 수요일', '2026-12-09'],
      ['다다음 주 월요일', '다다음 주 월요일', '2026-12-14'],
      ['지난주 월요일', '지난주 월요일', '2026-11-23'],
      ['다음주 화', '다음주 화', '2026-12-08'],
    ])('%s → %s (%s)', (text, phrase, ymd) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'date', phrase, start: 0, end: phrase.length, ymd }]);
    });

    it.each(['토요일', '토욜', '토요일까지', '토요일에'])(
      '오늘과 같은 요일(%s)은 오늘과 다음 주 둘을 ambiguous로 둔다',
      (text) => {
        const res = resolveSaid(text, SAT);
        assertSpans(text, res);
        expect(res).toHaveLength(1);
        expect(res[0]).toMatchObject({
          kind: 'date',
          ambiguous: ['2026-12-05', '2026-12-12'],
        });
        expect(res[0]!.ymd).toBeUndefined();
      },
    );
  });

  describe('② 달 없는 날', () => {
    it.each([
      ['14일', '14일', '2026-12-14'],
      ['14일에', '14일', '2026-12-14'],
      ['14일까지', '14일', '2026-12-14'],
      ['5일', '5일', '2026-12-05'],
      ['3일에 제출', '3일', '2027-01-03'],
    ])('%s → %s (%s)', (text, phrase, ymd) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'date', phrase, start: 0, end: phrase.length, ymd }]);
    });

    it('이번 달에 없는 날짜(11월의 31일)는 다음 있는 달로 넘긴다', () => {
      const nov = new Date('2026-11-20T01:00:00Z');
      const res = resolveSaid('31일까지', nov);
      assertSpans('31일까지', res);
      expect(res).toEqual([{ kind: 'date', phrase: '31일', start: 0, end: 3, ymd: '2026-12-31' }]);
    });
  });

  describe('③ 월·일 및 연·월·일', () => {
    it.each([
      ['12월 17일', '12월 17일', '2026-12-17'],
      ['12/17', '12/17', '2026-12-17'],
      ['12.17', '12.17', '2026-12-17'],
      ['17일(목)', '17일(목)', '2026-12-17'],
      ['12월 17일(목)', '12월 17일(목)', '2026-12-17'],
      ['12/17(목)', '12/17(목)', '2026-12-17'],
      ['12.17(목)', '12.17(목)', '2026-12-17'],
      ['2026-12-20', '2026-12-20', '2026-12-20'],
      ['2026.12.20', '2026.12.20', '2026-12-20'],
      ['2026년 12월 31일', '2026년 12월 31일', '2026-12-31'],
      ['1월 5일', '1월 5일', '2027-01-05'],
      ['1/5', '1/5', '2027-01-05'],
    ])('%s → %s (%s)', (text, phrase, ymd) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'date', phrase, start: 0, end: phrase.length, ymd }]);
    });
  });

  describe('④ 상대 날짜', () => {
    it.each([
      ['오늘', '2026-12-05'],
      ['내일', '2026-12-06'],
      ['모레', '2026-12-07'],
      ['글피', '2026-12-08'],
      ['어제', '2026-12-04'],
      ['그제', '2026-12-03'],
      ['그저께', '2026-12-03'],
      ['사흘 뒤', '2026-12-08'],
      ['3일 후', '2026-12-08'],
      ['이틀 뒤', '2026-12-07'],
      ['하루 후', '2026-12-06'],
      ['일주일 뒤', '2026-12-12'],
      ['2주 후', '2026-12-19'],
    ])('%s → %s', (text, ymd) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'date', phrase: text, start: 0, end: text.length, ymd }]);
    });
  });

  describe('⑤ 시각 (확정 + 1~7시 모호)', () => {
    it.each([
      ['오후 5시', '오후 5시', '17:00'],
      ['17시', '17시', '17:00'],
      ['오전 9시', '오전 9시', '09:00'],
      ['자정', '자정', '00:00'],
      ['정오', '정오', '12:00'],
      ['0시', '0시', '00:00'],
      ['9시', '9시', '09:00'],
      ['9시 반', '9시 반', '09:30'],
      ['12시', '12시', '12:00'],
      ['07:05', '07:05', '07:05'],
      ['15:30', '15:30', '15:30'],
      ['23:59', '23:59', '23:59'],
      ['저녁 8시', '저녁 8시', '20:00'],
      ['아침 8시 반', '아침 8시 반', '08:30'],
      ['밤 11시', '밤 11시', '23:00'],
      ['밤 12시', '밤 12시', '00:00'],
      ['오전 12시', '오전 12시', '00:00'],
      ['새벽 3시', '새벽 3시', '03:00'],
      ['점심 1시', '점심 1시', '13:00'],
      ['오후 2시 15분', '오후 2시 15분', '14:15'],
      ['오후 5시까지', '오후 5시', '17:00'],
    ])('%s → %s (%s)', (text, phrase, hm) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'time', phrase, start: 0, end: phrase.length, hm }]);
    });

    it.each([
      ['1시', '1시', ['01:00', '13:00']],
      ['3시', '3시', ['03:00', '15:00']],
      ['5시 반', '5시 반', ['05:30', '17:30']],
      ['5시 30분', '5시 30분', ['05:30', '17:30']],
      ['5시까지', '5시', ['05:00', '17:00']],
      ['6시 반', '6시 반', ['06:30', '18:30']],
      ['7시', '7시', ['07:00', '19:00']],
      ['7시 10분', '7시 10분', ['07:10', '19:10']],
      ['3:30', '3:30', ['03:30', '15:30']],
    ])('오전·오후 없는 1~7시(%s) → hm 없이 ambiguous %j', (text, phrase, ambiguous) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'time', phrase, start: 0, end: phrase.length, ambiguous }]);
      expect(res[0]!.hm).toBeUndefined();
    });
  });

  describe('⑥ 날짜+시각 결합 (datetime)', () => {
    it.each([
      ['금요일 오후 5시까지', '금요일 오후 5시', '2026-12-11', '17:00'],
      ['내일 오전 9시', '내일 오전 9시', '2026-12-06', '09:00'],
      ['12월 11일 23:59까지', '12월 11일 23:59', '2026-12-11', '23:59'],
      ['17일(목) 오후 2시', '17일(목) 오후 2시', '2026-12-17', '14:00'],
      ['14일에 오후 3시', '14일에 오후 3시', '2026-12-14', '15:00'],
      ['내일 자정까지', '내일 자정', '2026-12-06', '00:00'],
    ])('%s → datetime %s %s', (text, phrase, ymd, hm) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'datetime', phrase, start: 0, end: phrase.length, ymd, hm }]);
    });

    it('날짜 또는 시각이 모호한 결합은 추측하지 않고 ambiguous로 남긴다', () => {
      expect(resolveSaid('금요일 5시까지', SAT)).toEqual([
        {
          kind: 'datetime',
          phrase: '금요일 5시',
          start: 0,
          end: 6,
          ymd: '2026-12-11',
          ambiguous: ['05:00', '17:00'],
        },
      ]);
      expect(resolveSaid('토요일 오후 5시', SAT)).toEqual([
        {
          kind: 'datetime',
          phrase: '토요일 오후 5시',
          start: 0,
          end: 9,
          hm: '17:00',
          ambiguous: ['2026-12-05', '2026-12-12'],
        },
      ]);
      expect(resolveSaid('토요일 5시', SAT)).toEqual([
        {
          kind: 'datetime',
          phrase: '토요일 5시',
          start: 0,
          end: 6,
          ambiguous: [
            '2026-12-05 05:00',
            '2026-12-05 17:00',
            '2026-12-12 05:00',
            '2026-12-12 17:00',
          ],
        },
      ]);
    });
  });

  describe('⑦ 때 말 (part)', () => {
    it.each([
      ['아침', '아침', '아침'],
      ['아침에 알려줘', '아침', '아침'],
      ['점심쯤', '점심', '점심'],
      ['저녁에 만나자', '저녁', '저녁'],
      ['밤에 복습', '밤', '밤'],
    ])('%s → part %s', (text, phrase, part) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([{ kind: 'part', phrase, start: 0, end: phrase.length, part }]);
    });
  });

  describe('⑧ 기준에서의 차이 (offset)', () => {
    it.each([
      ['전날', '전날', -1, undefined, undefined],
      ['하루 전', '하루 전', -1, undefined, undefined],
      ['이틀 전', '이틀 전', -2, undefined, undefined],
      ['사흘 전', '사흘 전', -3, undefined, undefined],
      ['3일 전', '3일 전', -3, undefined, undefined],
      ['당일', '당일', 0, undefined, undefined],
      ['다음날', '다음날', 1, undefined, undefined],
      ['당일 아침', '당일 아침', 0, '아침', undefined],
      ['전날 저녁', '전날 저녁', -1, '저녁', undefined],
      ['일주일 전', '일주일 전', -7, undefined, undefined],
      ['2주 전', '2주 전', -14, undefined, undefined],
      ['당일 아침 8시', '당일 아침 8시', 0, undefined, '08:00'],
      ['하루 전 오후 5시', '하루 전 오후 5시', -1, undefined, '17:00'],
    ])('%s → offset %i', (text, phrase, offsetDays, part, hm) => {
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      const expected: SaidItem = {
        kind: 'offset',
        phrase,
        start: 0,
        end: phrase.length,
        offsetDays,
        ...(part ? { part: part as SaidItem['part'] } : {}),
        ...(hm ? { hm } : {}),
      };
      expect(res).toEqual([expected]);
    });
  });

  describe('⑨ 기간 (range)', () => {
    it('이번 주: 평일은 오늘~이번 일요일, 토·일은 다가오는 7일(오늘 포함)', () => {
      expect(resolveSaid('이번 주', WED_NIGHT)).toEqual([
        {
          kind: 'range',
          phrase: '이번 주',
          start: 0,
          end: 4,
          from: '2026-11-04',
          to: '2026-11-08',
        },
      ]);
      expect(resolveSaid('이번 주', FRI)).toEqual([
        {
          kind: 'range',
          phrase: '이번 주',
          start: 0,
          end: 4,
          from: '2026-12-04',
          to: '2026-12-06',
        },
      ]);
      // 토요일(2026-12-05) → 오늘 포함 7일(12-05 ~ 12-11)
      expect(resolveSaid('이번 주', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '이번 주',
          start: 0,
          end: 4,
          from: '2026-12-05',
          to: '2026-12-11',
        },
      ]);
      // 일요일(2026-11-08) → 오늘 포함 7일(11-08 ~ 11-14)
      expect(resolveSaid('이번 주', SUN)).toEqual([
        {
          kind: 'range',
          phrase: '이번 주',
          start: 0,
          end: 4,
          from: '2026-11-08',
          to: '2026-11-14',
        },
      ]);
    });

    it('다음 주·다다음 주·주말·이번 달·이번 학기', () => {
      expect(resolveSaid('다음 주', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '다음 주',
          start: 0,
          end: 4,
          from: '2026-12-07',
          to: '2026-12-13',
        },
      ]);
      expect(resolveSaid('다다음 주', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '다다음 주',
          start: 0,
          end: 5,
          from: '2026-12-14',
          to: '2026-12-20',
        },
      ]);
      expect(resolveSaid('주말', SAT)).toEqual([
        { kind: 'range', phrase: '주말', start: 0, end: 2, from: '2026-12-05', to: '2026-12-06' },
      ]);
      expect(resolveSaid('주말', WED_NIGHT)).toEqual([
        { kind: 'range', phrase: '주말', start: 0, end: 2, from: '2026-11-07', to: '2026-11-08' },
      ]);
      expect(resolveSaid('다음 주말', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '다음 주말',
          start: 0,
          end: 5,
          from: '2026-12-12',
          to: '2026-12-13',
        },
      ]);
      expect(resolveSaid('이번 달', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '이번 달',
          start: 0,
          end: 4,
          from: '2026-12-05',
          to: '2026-12-31',
        },
      ]);
      expect(resolveSaid('이번 학기', SAT)).toEqual([
        {
          kind: 'range',
          phrase: '이번 학기',
          start: 0,
          end: 5,
          from: '2026-12-05',
          to: '2026-12-31',
        },
      ]);
    });
  });

  describe('문장 전체 스캔·순수성·서울 경계·NFD', () => {
    it('글 전체에서 여러 표현을 순서대로 찾고 start/end가 정확하다', () => {
      const text = '수요일에 팀플 회의하고 금요일 오후 5시까지 보고서 내야 해, 전날 아침에 알려줘';
      const res = resolveSaid(text, SAT);
      assertSpans(text, res);
      expect(res).toEqual([
        { kind: 'date', phrase: '수요일', start: 0, end: 3, ymd: '2026-12-09' },
        {
          kind: 'datetime',
          phrase: '금요일 오후 5시',
          start: 13,
          end: 22,
          ymd: '2026-12-11',
          hm: '17:00',
        },
        { kind: 'offset', phrase: '전날 아침', start: 35, end: 40, offsetDays: -1, part: '아침' },
      ]);
    });

    it('순수 함수: 같은 입력에 항상 같은 출력', () => {
      const a = resolveSaid('14일 오후 5시까지 제출', SAT);
      const b = resolveSaid('14일 오후 5시까지 제출', SAT);
      expect(a).toEqual(b);
    });

    it('서울 자정·월말·연말 경계를 UTC 기준으로 정확히 계산한다', () => {
      expect(resolveSaid('오늘', new Date('2026-12-04T14:59:59Z'))[0]?.ymd).toBe('2026-12-04');
      expect(resolveSaid('오늘', new Date('2026-12-04T15:00:00Z'))[0]?.ymd).toBe('2026-12-05');
      expect(resolveSaid('내일', new Date('2026-11-30T01:00:00Z'))[0]?.ymd).toBe('2026-12-01');
      expect(resolveSaid('모레', new Date('2026-12-31T01:00:00Z'))[0]?.ymd).toBe('2027-01-02');
    });

    it('NFD 한글 입력에서도 원본 기준 start/end와 phrase가 일치한다', () => {
      const nfd = '과제 금요일 오후 5시까지'.normalize('NFD');
      const res = resolveSaid(nfd, SAT);
      assertSpans(nfd, res);
      expect(res).toHaveLength(1);
      expect(res[0]).toMatchObject({ kind: 'datetime', ymd: '2026-12-11', hm: '17:00' });
    });
  });
});

describe('resolveSaid — 읽지 말아야 하는 것 (AC4)', () => {
  it.each([
    '18점',
    '3개',
    '과제3',
    '2단원',
    '101호',
    '공학관 301호',
    '3.5',
    '4.5',
    '0.5',
    '학점 3.5',
    '평점 4.25',
    '18/20점',
    '3/5점',
    '2시간',
    '30분 동안',
    '2시간 30분',
    '3시간 전',
    '3일 동안',
    '3일간',
    '3일 만에',
    '1/2/3',
    '2024123456',
    '010-1234-5678',
    '010-12-17',
    '010.12.17',
    '02-123-4567',
    '2월 30일',
    '2/31',
    '13월 1일',
    '32일',
    '0일',
    '2026-02-29',
    '25시',
    '12:60',
    '오후 13시',
    '오전 15시',
    '오전 오후 3시',
    '세 시',
    '저녁 세 시에',
    '오후 두시',
    'https://evil.example/12/17',
    '<가림:이메일>',
    '군밤 먹었다',
    '밤색 가방',
    '이번 일은 넘어가자',
    '언젠가',
    '크리스마스',
    '',
  ])('%j → 빈 배열', (text) => {
    expect(resolveSaid(text, SAT)).toEqual([]);
  });

  it('"다음 주 수업"의 "수"는 수요일로 오인하지 않고 "다음 주" 기간만 읽는다', () => {
    const res = resolveSaid('다음 주 수업', SAT);
    assertSpans('다음 주 수업', res);
    expect(res).toEqual([
      { kind: 'range', phrase: '다음 주', start: 0, end: 4, from: '2026-12-07', to: '2026-12-13' },
    ]);
  });

  it('문장 속 비날짜 숫자(점수·호실·시간 길이)는 건너뛰고 실제 날짜만 뽑는다', () => {
    const text = '공학관 301호에서 2시간 시험 보고 18점 넘어야 해. 12월 18일 14:00';
    const res = resolveSaid(text, SAT);
    assertSpans(text, res);
    expect(res).toEqual([
      {
        kind: 'datetime',
        phrase: '12월 18일 14:00',
        start: 32,
        end: 45,
        ymd: '2026-12-18',
        hm: '14:00',
      },
    ]);
  });

  it('잘못된 Date를 넘겨도 던지지 않고 빈 배열을 돌려준다', () => {
    expect(resolveSaid('내일', new Date('invalid'))).toEqual([]);
  });
});

describe('resolveSaid — 기존 다섯 모듈 동등성 표 (AC5)', () => {
  type Row = readonly [module: string, text: string, now: Date, expected: Partial<SaidItem>];

  const EQUIVALENCE: readonly Row[] = [
    // 1. packages/shared/src/date/relative.test.ts (11줄)
    ['relative', '오늘', SUN, { kind: 'date', ymd: '2026-11-08' }],
    ['relative', '내일', SUN, { kind: 'date', ymd: '2026-11-09' }],
    ['relative', '모레', SUN, { kind: 'date', ymd: '2026-11-10' }],
    ['relative', '어제', SUN, { kind: 'date', ymd: '2026-11-07' }],
    ['relative', '다음 주 화요일', SUN, { kind: 'date', ymd: '2026-11-10' }],
    ['relative', '다음주 화', SUN, { kind: 'date', ymd: '2026-11-10' }],
    ['relative', '이번 주 금요일', SUN, { kind: 'date', ymd: '2026-11-06' }],
    ['relative', '지난주 월요일', SUN, { kind: 'date', ymd: '2026-10-26' }],
    ['relative', '다다음 주 월요일', SUN, { kind: 'date', ymd: '2026-11-16' }],
    ['relative', '화요일', SUN, { kind: 'date', ymd: '2026-11-10' }],
    ['relative', '내일', WED_NIGHT, { kind: 'date', ymd: '2026-11-05' }],

    // 2. packages/shared/src/date/range.test.ts (12줄)
    ['range', '오늘 마감 뭐 있어?', SUN, { kind: 'date', ymd: '2026-11-08' }],
    ['range', '내일 낼 거 있어?', SUN, { kind: 'date', ymd: '2026-11-09' }],
    ['range', '다음 주 마감은?', SUN, { kind: 'range', from: '2026-11-09', to: '2026-11-15' }],
    ['range', '다음주에 할 일', SUN, { kind: 'range', from: '2026-11-09', to: '2026-11-15' }],
    ['range', '11/23 마감 있어?', SUN, { kind: 'date', ymd: '2026-11-23' }],
    ['range', '11월 23일에 뭐 제출해?', SUN, { kind: 'date', ymd: '2026-11-23' }],
    ['range', '23일 마감 있나', SUN, { kind: 'date', ymd: '2026-11-23' }],
    ['range', '이번 주 마감', WED_NIGHT, { kind: 'range', from: '2026-11-04', to: '2026-11-08' }],
    ['range', '1/5 마감', DEC20, { kind: 'date', ymd: '2027-01-05' }],
    ['range', '3일 마감', DEC20, { kind: 'date', ymd: '2027-01-03' }],
    ['range', '이번 달', SUN, { kind: 'range', from: '2026-11-08', to: '2026-11-30' }],
    ['range', '이번 학기', SUN, { kind: 'range', from: '2026-11-08', to: '2026-12-31' }],
    ['range', '이번 달 23일', SUN, { kind: 'date', ymd: '2026-11-23' }],

    // 3. packages/shared/src/facts/normalize.test.ts (12줄)
    ['normalize', '오늘까지', FRI, { kind: 'date', ymd: '2026-12-04' }],
    ['normalize', '내일 제출', FRI, { kind: 'date', ymd: '2026-12-05' }],
    ['normalize', '글피', FRI, { kind: 'date', ymd: '2026-12-07' }],
    ['normalize', '이번 주 금요일', FRI, { kind: 'date', ymd: '2026-12-04' }],
    ['normalize', '다음 주 월요일까지', FRI, { kind: 'date', ymd: '2026-12-07' }],
    ['normalize', '12월 20일까지', FRI, { kind: 'date', ymd: '2026-12-20' }],
    ['normalize', '저녁 8시로 맞춰 줘', FRI, { kind: 'time', hm: '20:00' }],
    ['normalize', '오후 3시', FRI, { kind: 'time', hm: '15:00' }],
    ['normalize', '밤 12시', FRI, { kind: 'time', hm: '00:00' }],
    ['normalize', '새벽 3시', FRI, { kind: 'time', hm: '03:00' }],
    ['normalize', '07:05', FRI, { kind: 'time', hm: '07:05' }],
    ['normalize', '9시 반', FRI, { kind: 'time', hm: '09:30' }],
    [
      'normalize',
      '11월 30일 자정까지',
      new Date('2026-11-20T01:00:00Z'),
      { kind: 'datetime', ymd: '2026-11-30', hm: '00:00' },
    ],

    // 4. services/worker/src/routines/resolver.test.ts (8줄)
    ['resolver', '내일', MON, { kind: 'date', ymd: '2026-11-10' }],
    ['resolver', '다음 주 화요일', MON, { kind: 'date', ymd: '2026-11-17' }],
    ['resolver', '11월 20일', MON, { kind: 'date', ymd: '2026-11-20' }],
    ['resolver', '3월 2일', MON, { kind: 'date', ymd: '2027-03-02' }],
    ['resolver', '2026-12-31', MON, { kind: 'date', ymd: '2026-12-31' }],
    ['resolver', '아침 8시 반', MON, { kind: 'time', hm: '08:30' }],
    ['resolver', '저녁 7시', MON, { kind: 'time', hm: '19:00' }],
    ['resolver', '마감 당일 아침 8시', MON, { kind: 'offset', offsetDays: 0, hm: '08:00' }],

    // 5. services/worker/src/sync/push-required.test.ts (6줄)
    [
      'push-required',
      '12월 11일 23:59까지 PDF로 제출하세요.',
      FRI_POSTED,
      { kind: 'datetime', ymd: '2026-12-11', hm: '23:59' },
    ],
    ['push-required', '마감 12/9 까지', FRI_POSTED, { kind: 'date', ymd: '2026-12-09' }],
    [
      'push-required',
      '마감: 2026-12-20 오후 6시',
      FRI_POSTED,
      { kind: 'datetime', ymd: '2026-12-20', hm: '18:00' },
    ],
    ['push-required', '이번 주 금요일까지 제출', FRI_POSTED, { kind: 'date', ymd: '2026-12-04' }],
    ['push-required', '15일까지 내세요', FRI_POSTED, { kind: 'date', ymd: '2026-12-15' }],
    [
      'push-required',
      '시험 일시: 12월 18일 14:00. 장소: 공학관 301호',
      FRI_POSTED,
      { kind: 'datetime', ymd: '2026-12-18', hm: '14:00' },
    ],
  ];

  it.each(EQUIVALENCE)('[%s] %s', (_mod, text, now, expected) => {
    const res = resolveSaid(text, now);
    assertSpans(text, res);
    expect(res.length).toBeGreaterThanOrEqual(1);
    expect(res[0]).toMatchObject(expected);
  });

  it('동등성 표는 최소 25줄 이상이고 다섯 모듈을 고루 덮는다', () => {
    expect(EQUIVALENCE.length).toBeGreaterThanOrEqual(25);
    const modules = new Set(EQUIVALENCE.map((r) => r[0]));
    expect(modules).toEqual(
      new Set(['relative', 'range', 'normalize', 'resolver', 'push-required']),
    );
  });

  it('range.ts의 RANGE_WORDS 목록은 하나하나 모두 읽는다', () => {
    for (const word of RANGE_WORDS) {
      const res = resolveSaid(word, SUN);
      assertSpans(word, res);
      expect(res.length, word).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('resolveSaid — 기존 함수와의 의도된 차이 (AC5)', () => {
  it.each([
    [
      '토·일의 "이번 주"는 오늘 포함 다가오는 7일(range.ts는 일요일 하루)',
      '이번 주 마감 알려줘',
      SUN,
      { kind: 'range', from: '2026-11-08', to: '2026-11-14' },
    ],
    [
      '오늘과 같은 요일 단독은 추측하지 않고 ambiguous(relative.ts는 오늘 고정)',
      '일요일',
      SUN,
      { kind: 'date', ambiguous: ['2026-11-08', '2026-11-15'] },
    ],
    [
      '"X까지"는 대상 날짜 하나로 읽고 조회 창 변환은 호출자가 한다(range.ts는 today~X)',
      '금요일까지 낼 거',
      SUN,
      { kind: 'date', ymd: '2026-11-13' },
    ],
    [
      '새벽(00~04시) "내일"은 달력상 내일이며 창 확장은 호출자가 한다(range.ts는 오늘·내일)',
      '내일 마감 있어?',
      MON_EARLY,
      { kind: 'date', ymd: '2026-11-10' },
    ],
    [
      '오전·오후 없는 7시는 모호(normalize.ts·resolver.ts는 07:00 고정)',
      '7시 10분',
      FRI,
      { kind: 'time', ambiguous: ['07:10', '19:10'] },
    ],
    [
      '때 말 단독은 part로 돌려주고 대표 시각 매핑은 호출자가 한다(normalize.ts·resolver.ts는 08:00/12:00/18:00/21:00)',
      '점심쯤 알려줘',
      FRI,
      { kind: 'part', part: '점심' },
    ],
    [
      '반년 넘게 지난 월·일은 다음 해로 본다(normalize.ts는 올해 + past:true)',
      '3월 5일',
      FRI,
      { kind: 'date', ymd: '2027-03-05' },
    ],
    [
      '"자정"은 표준 HH:MM 00:00으로 통일한다(push-required.ts는 24:00)',
      '내일 자정까지 제출',
      FRI_POSTED,
      { kind: 'datetime', ymd: '2026-12-05', hm: '00:00' },
    ],
  ])('%s', (_reason, text, now, expected) => {
    const res = resolveSaid(text, now);
    assertSpans(text, res);
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject(expected);
  });
});
