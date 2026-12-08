import { describe, expect, it } from 'vitest';
import { cleanSummary, itemSummarySchema, SUMMARY_MAX } from './item-summary';

const ok = (over: Record<string, unknown> = {}) => ({
  title: '팀 발표 PPT와 대본 올리기',
  what: 'PPT와 대본',
  where: 'LMS 과제 칸',
  kind: 'assignment',
  ...over,
});

describe('cleanSummary (D-517)', () => {
  it('정상 값은 그대로 지난다', () => {
    expect(cleanSummary(ok())).toEqual({
      title: '팀 발표 PPT와 대본 올리기',
      what: 'PPT와 대본',
      where: 'LMS 과제 칸',
      kind: 'assignment',
    });
  });

  it('what·where가 비었거나 없으면 null이고 결과는 산다', () => {
    expect(cleanSummary(ok({ what: '', where: '' }))).toMatchObject({ what: null, where: null });
    expect(cleanSummary({ title: '제목', kind: 'event' })).toEqual({
      title: '제목',
      what: null,
      where: null,
      kind: 'event',
    });
    expect(cleanSummary(ok({ what: 5, where: { a: 1 } }))).toMatchObject({
      what: null,
      where: null,
    });
  });

  it('객체가 아니거나 kind가 틀리면 버린다', () => {
    for (const raw of [null, undefined, 'x', 3, [], [ok()]]) expect(cleanSummary(raw)).toBeNull();
    expect(cleanSummary(ok({ kind: 'exam' }))).toBeNull();
    expect(cleanSummary(ok({ kind: undefined }))).toBeNull();
  });

  describe('날짜·시각 모양(형식별)은 그 칸을 비운다', () => {
    const dates = [
      '12월 3일',
      '12월',
      '3월에 제출',
      '12/3',
      '12/03까지',
      '12.3',
      '11.20',
      '11.20 제출',
      '2026-12-03',
      '2026.12.03',
      '2026/12/3',
      '2026-12',
      '2026년',
      '20261203',
      '23:59',
      '9:05 마감',
      '23：59',
      '오후 3시',
      '오전 9시',
      '오후3',
      '3시까지',
      '3pm',
      '3 PM',
      'PM 3',
      '3일 안에',
      '10일 뒤',
      'Dec 3',
      'December 3rd',
      '3 Dec',
      '3rd of March',
      '１２월 ３일',
      '１２／３',
      '㋃ 3일',
      '12月3日',
      '٣ يناير',
      '12．3',
      '12。3',
      '2026-12-03',
    ];
    for (const d of dates) {
      it(`'${d}'`, () => {
        expect(cleanSummary(ok({ what: d }))).toMatchObject({ what: null });
        expect(cleanSummary(ok({ where: d }))).toMatchObject({ where: null });
        expect(cleanSummary(ok({ title: d }))).toBeNull();
      });
    }

    it('칸 하나만 걸리면 그 칸만 비운다', () => {
      expect(cleanSummary(ok({ what: '12월 3일까지 PPT', where: 'LMS' }))).toMatchObject({
        title: '팀 발표 PPT와 대본 올리기',
        what: null,
        where: 'LMS',
      });
    });
  });

  describe('숫자만으로 된 이름은 날짜가 아니므로 통과한다', () => {
    const names = [
      '15주차',
      '과제 3',
      '3조',
      '2차 발표',
      '3일차 실습',
      '2시간 분량',
      'Week 3',
      '1차 퀴즈 10문제',
      '팀 3 프로젝트',
      '제 12장',
      '100점 만점',
      '1:1 면담',
      '월요일 발표',
      'Marketing 3',
      '13.45',
    ];
    for (const n of names) {
      it(`'${n}'`, () => {
        expect(
          cleanSummary(ok({ title: n.length > 20 ? '제목' : n, what: n.length > 50 ? null : n })),
        ).toMatchObject({
          title: n,
          what: n,
        });
      });
    }
  });

  describe('주소는 그 칸을 비운다', () => {
    const urls = [
      'http://evil.example/x',
      'https://evil.example',
      'HTTPS://EVIL.EXAMPLE',
      'www.evil.example',
      'WWW . evil . example',
      'www。evil。example',
      'ｈｔｔｐｓ：／／evil.example',
      'ht\u200Btps://evil.example',
      'ht\ntps://evil.example',
      'h\u0338ttps://evil.example',
      'ftp://evil.example',
      'javascript:alert(1)',
      'mailto:a@b.c',
      '[여기](evil)',
      'a ] ( b',
      'https ://x',
      'https:/ /x',
    ];
    for (const u of urls) {
      it(JSON.stringify(u), () => {
        expect(cleanSummary(ok({ what: `보기 ${u}` }))).toMatchObject({ what: null });
        expect(cleanSummary(ok({ where: u }))).toMatchObject({ where: null });
        expect(cleanSummary(ok({ title: u }))).toBeNull();
      });
    }
  });

  describe('금지 문자는 지우거나(제어·영폭·양방향·태그·줄바꿈) 칸을 비운다', () => {
    it('영폭·양방향·태그·제어 문자를 지운다', () => {
      const dirty = '팀\u200B 발\u202E표\u2066 \u0000PPT\u{E0041}\uFEFF\u00AD\u2060';
      expect(cleanSummary(ok({ title: dirty }))?.title).toBe('팀 발표 PPT');
    });

    it('줄바꿈·탭은 한 칸 공백이 된다', () => {
      expect(cleanSummary(ok({ title: '팀\n\n발표\t올리기\r\n' }))?.title).toBe('팀 발표 올리기');
      expect(cleanSummary(ok({ title: '팀\u2028발표\u2029올리기' }))?.title).toBe('팀 발표 올리기');
    });

    it('지운 뒤 비면 title은 결과 전체 버림, what은 null', () => {
      expect(cleanSummary(ok({ title: '\u200B\u202E \n' }))).toBeNull();
      expect(cleanSummary(ok({ what: '\u200B\u202E \n' }))).toMatchObject({ what: null });
    });

    it('지운 뒤에 드러나는 주소·날짜도 잡는다', () => {
      expect(cleanSummary(ok({ what: 'h\u200Bttp\u200B://x.y' }))).toMatchObject({ what: null });
      expect(cleanSummary(ok({ what: '1\u200B2월' }))).toMatchObject({ what: null });
    });

    it('NFKC로 정리한다(전각 영문·숫자)', () => {
      expect(cleanSummary(ok({ title: 'ＰＰＴ 올리기' }))?.title).toBe('PPT 올리기');
    });
  });

  describe('길이 경계는 글자(코드 포인트) 수다', () => {
    it('title 20자는 되고 21자는 버린다, 1자도 된다', () => {
      expect(cleanSummary(ok({ title: '가'.repeat(SUMMARY_MAX.title) }))).not.toBeNull();
      expect(cleanSummary(ok({ title: '가'.repeat(SUMMARY_MAX.title + 1) }))).toBeNull();
      expect(cleanSummary(ok({ title: '가' }))).not.toBeNull();
      expect(cleanSummary(ok({ title: '' }))).toBeNull();
    });
    it('what 50자·where 30자는 되고 넘으면 그 칸만 null', () => {
      expect(cleanSummary(ok({ what: '가'.repeat(50), where: '가'.repeat(30) }))).toMatchObject({
        what: '가'.repeat(50),
        where: '가'.repeat(30),
      });
      expect(cleanSummary(ok({ what: '가'.repeat(51), where: '가'.repeat(31) }))).toMatchObject({
        what: null,
        where: null,
      });
    });
    it('이모지 같은 보조 평면 글자도 한 글자로 센다', () => {
      expect(cleanSummary(ok({ title: '😀'.repeat(20) }))).not.toBeNull();
      expect(cleanSummary(ok({ title: '😀'.repeat(21) }))).toBeNull();
    });
    it('길이는 지운 뒤 기준이다', () => {
      expect(cleanSummary(ok({ title: '가'.repeat(20) + '\u200B\u200B' }))).not.toBeNull();
    });
  });

  it('스키마는 같은 상한을 쓴다', () => {
    expect(itemSummarySchema.safeParse(ok()).success).toBe(true);
    expect(itemSummarySchema.safeParse(ok({ title: '' })).success).toBe(false);
    expect(itemSummarySchema.safeParse(ok({ title: '가'.repeat(21) })).success).toBe(false);
    expect(itemSummarySchema.safeParse(ok({ what: '' })).success).toBe(true);
    expect(itemSummarySchema.safeParse(ok({ what: '가'.repeat(51) })).success).toBe(false);
    expect(itemSummarySchema.safeParse(ok({ where: '가'.repeat(31) })).success).toBe(false);
    expect(itemSummarySchema.safeParse(ok({ kind: 'x' })).success).toBe(false);
  });

  describe('속성 시험: 어떤 문자열이 들어와도 결과에 금지 문자·주소·날짜 모양이 없다', () => {
    // 시드 고정 난수. 위험 조각과 글자를 섞어 만든 문자열을 많이 넣는다
    let seed = 517;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    const pieces = [
      ...'0123456789',
      ...'월일시년:/.-,',
      ...'가나다 라마 abcXYZ ',
      'http',
      '://',
      'www',
      '.',
      '。',
      ']',
      '(',
      '\u200B',
      '\u202E',
      '\u2066',
      '\u0000',
      '\n',
      '\t',
      '\u{E0041}',
      '\uFEFF',
      '１２',
      '：',
      '／',
      'pm',
      '오후',
      'Dec',
      '😀',
      '\uD800',
      '\u0338',
    ];
    const gen = () => {
      const n = Math.floor(rnd() * 25);
      let s = '';
      for (let i = 0; i < n; i++) s += pieces[Math.floor(rnd() * pieces.length)];
      return s;
    };
    // 시험이 쓰는 판정은 구현과 별개로 거칠게 잡는다(날짜·시각 단위가 숫자 뒤에 오면 안 된다)
    const FORBIDDEN_CHAR = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\u2028\u2029]/u;
    const URL_ANY = /:\s*\/\s*\/|www\s*[.。]|\]\s*\(/i;
    const DATE_ANY =
      /\d\s*[월일년시]|(?<!\d)\d{1,2}\s*:\s*[0-5]\d(?!\d)|(?:오전|오후)\s*\d|\d\s*pm(?![a-z])|(?<!\d)(?:[1-9]|1[0-2])\s*[/.]\s*(?:[1-9]|[12]\d|3[01])(?!\d)|(?<!\d)(?:19|20)\d\d\s*[-/.]\s*\d/i;

    it('3000개', () => {
      let kept = 0;
      for (let i = 0; i < 3000; i++) {
        const raw = { title: gen(), what: gen(), where: gen(), kind: 'event' };
        const out = cleanSummary(raw);
        if (!out) continue;
        for (const v of [out.title, out.what, out.where]) {
          if (v === null) continue;
          kept++;
          expect(FORBIDDEN_CHAR.test(v)).toBe(false);
          expect(URL_ANY.test(v), JSON.stringify([raw, v])).toBe(false);
          expect(DATE_ANY.test(v), JSON.stringify([raw, v])).toBe(false);
          expect(v).toBe(v.trim());
          expect(v.includes('  ')).toBe(false);
        }
        // 한 번 닦은 값은 다시 닦아도 같다
        expect(cleanSummary({ ...out })).toEqual(out);
      }
      expect(kept).toBeGreaterThan(100);
    });
  });
});
