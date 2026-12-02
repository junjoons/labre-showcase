import { describe, expect, it } from 'vitest';
import {
  LIST_CAP,
  NEXT_PREVIEW,
  deadlineFirstLine,
  deadlineListText,
  staleTail,
  deadlinesText,
  escapeMarkdown,
  oneLine,
  noticesText,
  orderDeadlines,
  slotClockText,
  slotDayText,
  slotDueText,
  slotLeftText,
  slotOnceText,
  slotShortText,
  withoutNewTag,
} from './answers';
import { parseChipLine } from './chips';

const NOW = new Date('2026-11-02T03:00:00Z'); // 11/2(월) 12:00 서울

describe('마감 답 템플릿: 과제·토론 (D-73, D-196 줄 모양)', () => {
  const URL_A = 'https://learning.hanyang.ac.kr/courses/90101/assignments/5001';
  const typed = (over: Record<string, unknown>) => ({
    title: '[가상] 에세이',
    due_at: '2026-11-05T14:59:00Z',
    course: '202600XX00001_[가상]과목A',
    type: 'assignment' as const,
    ...over,
  });

  it('과제는 영상과 같은 과목 칩 묶음이고, 주소는 글자 대신 링크 제목이다', () => {
    const text = deadlinesText({
      label: '이번 주',
      items: [
        typed({ url: URL_A }),
        {
          title: '[가상] 9주차 강의',
          due_at: '2026-11-04T14:59:00Z',
          course: '202600XX00001_[가상]과목A',
          minutes: 30,
        },
      ],
      now: NOW,
    });
    expect(text).toBe(
      [
        '이번 주 마감 2건이에요.',
        '',
        '### 📘 \\[가상\\]과목A · 2개',
        '- \\[가상\\] 9주차 강의 (~11/4(수) 23:59 · D-2 · 영상 30분)',
        `- [\\[가상\\] 에세이](${URL_A}) (~11/5(목) 23:59 · D-3)`,
      ].join('\n'),
    );
    expect(text).not.toContain(` ${URL_A}`);
  });

  it('토론은 "토론:"을 붙이고 제목은 그대로, 영상 길이는 영상만 보인다', () => {
    const text = deadlinesText({
      label: '이번 주',
      items: [typed({ type: 'discussion', title: '[가상] 3주차 토론', minutes: 12 })],
      now: NOW,
    });
    expect(text.split('\n').at(-1)).toBe('- 토론: \\[가상\\] 3주차 토론 (~11/5(목) 23:59 · D-3)');
  });

  it('열리는 날이 미래면 "(예정)"과 "M/D(요일) 열림 ~ M/D(요일) HH:MM", 오늘이면 오늘 열림, 지났으면 마감만', () => {
    const future = deadlinesText({
      label: '다음 달',
      items: [typed({ opens_at: '2026-11-15T15:00:00Z', due_at: '2026-12-17T14:59:00Z' })],
      now: NOW,
    });
    expect(future.split('\n').at(-1)).toBe(
      '- (예정) \\[가상\\] 에세이 (11/16(월) 열림 ~ 12/17(목) 23:59)',
    );
    const today = deadlinesText({
      label: '이번 주',
      items: [typed({ opens_at: '2026-11-02T06:00:00Z' })],
      now: NOW,
    });
    expect(today.split('\n').at(-1)).toBe(
      '- \\[가상\\] 에세이 (~11/5(목) 23:59 · D-3 · 오늘 열림)',
    );
    const past = deadlinesText({
      label: '이번 주',
      items: [typed({ opens_at: '2026-10-31T15:00:00Z' })],
      now: NOW,
    });
    expect(past.split('\n').at(-1)).toBe('- \\[가상\\] 에세이 (~11/5(목) 23:59 · D-3)');
  });

  it('지난 마감 묶음은 물을 때만(overdue) 따로 보인다', () => {
    const base = { label: '이번 주', items: [typed({})], now: NOW };
    expect(deadlinesText(base)).not.toContain('지난 마감');
    const late = typed({ title: '[가상] 과제2', due_at: '2026-10-30T14:59:00Z' });
    const text = deadlinesText({ ...base, overdue: [late] });
    expect(text).toBe(
      [
        '이번 주 마감 1건이에요.',
        '',
        '### 📘 \\[가상\\]과목A · 1개',
        '- \\[가상\\] 에세이 (~11/5(목) 23:59 · D-3)',
        '',
        '지난 마감 1건이에요.',
        '',
        '### 📘 \\[가상\\]과목A · 1개',
        '- \\[가상\\] 과제2 (~10/30(금) 23:59 · 지났어요)',
      ].join('\n'),
    );
    expect(deadlinesText({ ...base, overdue: [] })).toContain('지난 마감은 없어요.');
  });

  it('학생 형식의 {type}은 과제·토론·영상이고 {type}이 없으면 토론 제목에 "토론:"을 붙인다', () => {
    const items = [typed({ type: 'discussion', title: 'T' }), typed({ title: 'A' })];
    const withType = deadlinesText({ label: '이번 주', items, now: NOW, line: '{type} {title}' });
    expect(withType).toContain('과제 A');
    expect(withType).toContain('토론 T');
    const plain = deadlinesText({ label: '이번 주', items, now: NOW, line: '{title} · {due}' });
    expect(plain).toContain('토론: T · 11/5(목) 23:59');
  });
});

describe('마감 답 템플릿(D-55, 학생이 준 형식, D-196 줄 모양)', () => {
  const row = (title: string, due_at: string, course?: string, minutes?: number) => ({
    title,
    due_at,
    ...(course ? { course } : {}),
    ...(minutes ? { minutes } : {}),
  });

  it('첫 줄은 기간 답, 빈 줄 뒤 과목 칩 묶음, 항목은 "- 제목 (~M/D(요일) HH:MM · D-n · 영상 N분)"', () => {
    const text = deadlinesText({
      label: '내일까지',
      items: [
        row('3주차 강의', '2026-11-03T14:59:00Z', '202600XX00005_과목D', 32),
        row('Ch21 과제', '2026-11-03T05:00:00Z', '202600XX00002_과목B'),
        row('Ch22 영상', '2026-11-03T14:59:00Z', '202600XX00002_과목B', 18),
      ],
      now: NOW,
    });
    expect(text).toBe(
      [
        '내일까지 마감 3건이에요.',
        '',
        '### 📘 과목B · 2개',
        '- Ch21 과제 (~11/3(화) 14:00 · D-1)',
        '- Ch22 영상 (~11/3(화) 23:59 · D-1 · 영상 18분)',
        '',
        '### 📘 과목D · 1개',
        '- 3주차 강의 (~11/3(화) 23:59 · D-1 · 영상 32분)',
      ].join('\n'),
    );
  });

  it('과목은 가장 이른 마감 순이고 orderDeadlines가 화면 순서(item_update 번호)를 정한다', () => {
    const items = [
      row('B1', '2026-11-04T00:00:00Z', 'B'),
      row('A1', '2026-11-05T00:00:00Z', 'A'),
      row('B2', '2026-11-06T00:00:00Z', 'B'),
      row('A0', '2026-11-03T00:00:00Z', 'A'),
    ];
    expect(orderDeadlines(items).map((i) => i.title)).toEqual(['A0', 'A1', 'B1', 'B2']);
  });

  it('이미 지난 마감은 지났다고 표시한다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('퀴즈', '2026-11-02T00:00:00Z', 'A'), row('과제', '2026-11-02T14:59:00Z', 'A')],
      now: NOW,
    });
    expect(text).toBe(
      '오늘 마감 2건이에요.\n\n### 📘 A · 2개\n- 퀴즈 (~11/2(월) 09:00 · 지났어요)\n- 과제 (~11/2(월) 23:59 · D-day)',
    );
  });

  it('비면 "없어요" 한 줄 뒤 다음 마감을 같은 묶음으로 5줄까지', () => {
    expect(deadlinesText({ label: '내일', items: [], now: NOW })).toBe('내일 마감은 없어요.');
    const next = Array.from({ length: 7 }, (_, i) =>
      row(`과제${i}`, `2026-11-2${i}T14:59:00Z`, i % 2 ? '과목B' : '과목D'),
    );
    const text = deadlinesText({ label: '내일', items: [], next, now: NOW });
    const lines = text.split('\n');
    expect(lines[0]).toBe('내일 마감은 없어요.');
    expect(lines[1]).toBe('');
    expect(lines.filter((l) => l.startsWith('- '))).toHaveLength(5);
    expect(lines[2]).toBe('### 📘 과목D · 3개');
    expect(text).not.toMatch(/과제5|과제6/);
  });

  it('5건까지만 보이고 나머지 수를 쓴다(개수 줄은 전체)', () => {
    const items = Array.from({ length: 8 }, (_, i) => row(`과제${i}`, '2026-11-05T00:00:00Z', 'A'));
    const lines = deadlinesText({ label: '이번 주', items, now: NOW }).split('\n');
    expect(lines[0]).toBe('이번 주 마감 8건이에요.');
    expect(lines.filter((l) => l.startsWith('- '))).toHaveLength(5);
    expect(lines.at(-1)).toBe('외 3건');
  });

  it('과목을 모르는 항목은 묶음 제목 없이 맨 뒤에 둔다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('퀴즈', '2026-11-02T14:59:00Z'), row('과제', '2026-11-02T10:00:00Z', 'A')],
      now: NOW,
    });
    expect(text).toBe(
      '오늘 마감 2건이에요.\n\n### 📘 A · 1개\n- 과제 (~11/2(월) 19:00 · D-day)\n\n- 퀴즈 (~11/2(월) 23:59 · D-day)',
    );
  });

  it('같은 과목·같은 마감 영상 셋 이상은 루틴 본문에서도 한 줄이다', () => {
    const v = (t: string) => row(t, '2026-11-03T14:59:00Z', '202600XX00002_과목B', 20);
    const text = deadlinesText({
      label: '내일까지',
      items: [v('Ch4'), v('Ch5'), v('Ch6')],
      now: NOW,
    });
    expect(text.split('\n').slice(2)).toEqual([
      '### 📘 과목B · 3개',
      '- 출결 영상 3개 (~11/3(화) 23:59 · D-1): Ch4 · Ch5 · Ch6',
    ]);
  });

  it('새 조회가 실패해 동기화 데이터로 답하면 받아 둔 때만 적고 원인은 적지 않는다(D-135)', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('과제', '2026-11-02T14:59:00Z', 'A')],
      now: NOW,
      staleMinutes: 32,
    });
    expect(text.split('\n').at(-1)).toBe('32분 전에 받아 둔 목록이에요.');
    expect(text).not.toMatch(/못 열어서|안 열려서|늦어서/);
  });

  it('모델이 쓰는 말이 아니라 템플릿이다: 칩 줄 말고는 제목·강조·번호 기호가 없다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('과제', '2026-11-02T14:59:00Z', 'A')],
      now: NOW,
    });
    expect(text).not.toMatch(/\*\*|^\d+\. /m);
    for (const l of text.split('\n').filter((x) => x.startsWith('#')))
      expect(parseChipLine(l)).not.toBeNull();
  });
});

describe('공지 답 템플릿', () => {
  it('제목과 링크를 그대로 싣는다', () => {
    expect(
      noticesText([
        { title: '장학 안내', url: 'https://example.com/n' },
        { title: '특강', url: null },
      ]),
    ).toBe('찾은 공지예요.\n- 장학 안내 https://example.com/n\n- 특강');
  });

  it('없으면 해요체로 쓴다', () => {
    expect(noticesText([])).toBe('맞는 공지를 찾지 못했어요.');
  });
});

describe('학생 형식의 마감 한 줄(D-57, profiles.deadline_line)', () => {
  const items = [
    { title: 'Ch21 과제', due_at: '2026-11-03T05:00:00Z', course: '202600XX00002_과목B' },
    {
      title: '3주차 강의',
      due_at: '2026-11-03T14:59:00Z',
      course: '202600XX00005_과목D',
      minutes: 32,
    },
  ];

  it('형식에 {course}가 있으면 과목 묶음 머리 없이 한 줄씩 그 형식으로 쓴다', () => {
    const text = deadlinesText({
      label: '내일까지',
      items,
      now: NOW,
      line: '[{course}] {title} · {due} · {video_length}',
    });
    expect(text).toBe(
      [
        '내일까지 마감 2건이에요.',
        '',
        '[과목B] Ch21 과제 · 11/3(화) 14:00',
        '[과목D] 3주차 강의 · 11/3(화) 23:59 · 영상 32분',
      ].join('\n'),
    );
  });

  it('{course}가 없으면 과목 칩 머리는 그대로 두고 항목 줄은 형식 그대로(글머리 없음), 빈 값의 구분자와 괄호는 지운다', () => {
    const text = deadlinesText({
      label: '내일까지',
      items,
      now: NOW,
      line: '({type}) {title} | {due_relative}',
    });
    expect(text).toBe(
      [
        '내일까지 마감 2건이에요.',
        '',
        '### 📘 과목B · 1개',
        'Ch21 과제 | 내일',
        '',
        '### 📘 과목D · 1개',
        '(영상) 3주차 강의 | 내일',
      ].join('\n'),
    );
  });

  it('지난 마감은 {due_relative}가 지났어요, 허용되지 않은 형식이면 기본 형식', () => {
    const past = [{ title: '퀴즈', due_at: '2026-11-02T00:00:00Z', course: 'A' }];
    expect(
      deadlinesText({ label: '오늘', items: past, now: NOW, line: '{title} - {due_relative}' }),
    ).toBe('오늘 마감 1건이에요.\n\n### 📘 A · 1개\n퀴즈 - 지났어요');
    expect(deadlinesText({ label: '오늘', items: past, now: NOW, line: '{title} 꼭 해' })).toBe(
      deadlinesText({ label: '오늘', items: past, now: NOW }),
    );
  });
});
// D-99 사실 자리 값. 서울 시각 경계(23:59·00:00·월말·연말)와 턴의 now 하나
describe('사실 자리 값 (D-99)', () => {
  const kst = (local: string) => new Date(`${local}+09:00`);

  it('due: 오늘·내일 HH:MM, 그 뒤는 M/D(요일) HH:MM', () => {
    const now = kst('2026-11-12T10:00:00');
    expect(slotDueText(kst('2026-11-12T23:59:00'), now)).toBe('오늘 23:59');
    expect(slotDueText(kst('2026-11-13T00:00:00'), now)).toBe('내일 00:00');
    expect(slotDueText(kst('2026-11-13T23:59:00'), now)).toBe('내일 23:59');
    expect(slotDueText(kst('2026-11-14T00:00:00'), now)).toBe('11/14(토) 00:00');
    expect(slotDueText(kst('2026-11-11T23:59:00'), now)).toBe('11/11(수) 23:59');
  });

  it('due: 23:59에 본 다음 날 00:00은 내일, 00:00에 본 같은 날 23:59는 오늘', () => {
    expect(slotDueText(kst('2026-11-13T00:00:00'), kst('2026-11-12T23:59:00'))).toBe('내일 00:00');
    expect(slotDueText(kst('2026-11-13T23:59:00'), kst('2026-11-13T00:00:00'))).toBe('오늘 23:59');
  });

  it('due: 월말과 연말을 넘는다', () => {
    expect(slotDueText(kst('2026-12-01T09:00:00'), kst('2026-11-30T22:00:00'))).toBe('내일 09:00');
    expect(slotDueText(kst('2027-01-01T23:59:00'), kst('2026-12-31T23:00:00'))).toBe('내일 23:59');
    expect(slotDueText(kst('2027-01-03T18:00:00'), kst('2026-12-31T23:00:00'))).toBe(
      '1/3(일) 18:00',
    );
  });

  it('due: 시스템 시간대와 상관없이 서울(UTC 15:00은 다음 날 00:00)', () => {
    expect(slotDueText(new Date('2026-11-12T15:00:00Z'), new Date('2026-11-12T05:00:00Z'))).toBe(
      '내일 00:00',
    );
  });

  it('left: N분·N시간·N일, 지났으면 null', () => {
    const now = kst('2026-11-12T23:00:00');
    expect(slotLeftText(kst('2026-11-12T23:59:00'), now)).toBe('59분');
    expect(slotLeftText(kst('2026-11-12T23:00:30'), now)).toBe('1분');
    expect(slotLeftText(kst('2026-11-13T00:00:00'), now)).toBe('1시간');
    expect(slotLeftText(kst('2026-11-13T22:59:00'), now)).toBe('23시간');
    expect(slotLeftText(kst('2026-11-13T23:00:00'), now)).toBe('1일');
    expect(slotLeftText(kst('2026-11-16T22:00:00'), now)).toBe('3일');
    expect(slotLeftText(now, now)).toBeNull();
    expect(slotLeftText(kst('2026-11-12T22:00:00'), now)).toBeNull();
  });

  it('day: M월 D일(요일)', () => {
    expect(slotDayText('2026-11-18')).toBe('11월 18일(수)');
    expect(slotDayText('2027-01-01')).toBe('1월 1일(금)');
  });

  it('when: 오전·오후 N시, 분이 있으면 N시 M분', () => {
    expect(slotClockText(0, 0)).toBe('오전 12시');
    expect(slotClockText(9, 0)).toBe('오전 9시');
    expect(slotClockText(12, 0)).toBe('오후 12시');
    expect(slotClockText(15, 30)).toBe('오후 3시 30분');
    expect(slotClockText(23, 59)).toBe('오후 11시 59분');
    expect(slotOnceText(kst('2026-11-14T15:00:00'))).toBe('11/14(토) 오후 3시');
    expect(slotOnceText(kst('2027-01-01T00:05:00'))).toBe('1/1(금) 오전 12시 5분');
  });

  it('제목 줄임: 24자 이하는 그대로, 넘으면 첫 :·( 앞이나 20자+…', () => {
    expect(slotShortText('과제3')).toBe('과제3');
    expect(slotShortText('가'.repeat(24))).toBe('가'.repeat(24));
    expect(slotShortText('중간 보고서: 데이터 분석 결과 정리와 발표 자료 제출')).toBe(
      '중간 보고서',
    );
    expect(slotShortText('기말 프로젝트 (팀별 발표 영상과 보고서 함께 제출)')).toBe(
      '기말 프로젝트',
    );
    expect(slotShortText('가나다라마바사아자차카타파하가나다라마바사아자차카')).toBe(
      '가나다라마바사아자차카타파하가나다라마바…',
    );
    // : 앞이 한 글자면 20자+…
    expect(slotShortText('A: 아주 긴 제목이 이어지는 과제 안내 문서 제출 기한')).toBe(
      'A: 아주 긴 제목이 이어지는 과제…',
    );
  });
});

// D-101 피클식 목록: 목록 글(첫 줄 없음), 상한 10건 + 외 N건(지난·오늘·내일은 안 자름), by_course·by_due, 각주, 보인 순서
describe('마감 목록 글 (D-101, D-196 칩 머리 + 글머리 + 링크 제목 + 괄호 꼬리)', () => {
  const kst = (local: string) => new Date(`${local}+09:00`);
  /** 11/12(목) 12:00 서울 */
  const now = kst('2026-11-12T12:00:00');
  const CRS_A = '202600XX00001_과목F';
  const CRS_B = '202600XX00003_도시문화';
  const URL_A = 'https://learning.hanyang.ac.kr/courses/90101/assignments/5003';
  const VID = (n: number) => `https://learning.hanyang.ac.kr/courses/90101/modules/items/${n}`;
  const row = (title: string, due: string, over: Record<string, unknown> = {}) => ({
    title,
    due_at: kst(due).toISOString(),
    course: CRS_A,
    ...over,
  });
  const lines = (text: string) => text.split('\n');

  it('코드 첫 줄은 기간 말과 건수로 만든다', () => {
    expect(deadlineFirstLine('내일까지', 2)).toBe('내일까지 마감 2건이에요.');
    expect(deadlineFirstLine('내일까지', 0)).toBe('내일까지 마감은 없어요.');
  });

  it('by_course: 과목 칩(개수) + "- 링크 제목 (~마감 · D-n · 영상 길이)", 묶음 사이 빈 줄, 첫 줄은 목록 글에 없다', () => {
    const { text, shown } = deadlineListText({
      view: 'by_course',
      items: [
        row('과제3', '2026-11-13T23:59:00', { type: 'assignment', url: URL_A }),
        row('10주차 강의', '2026-11-16T23:59:00', { minutes: 42 }),
        row('발표 준비', '2026-11-14T23:59:00', { course: CRS_B }),
      ],
      now,
    });
    expect(text).toBe(
      [
        '### 📘 과목F · 2개',
        `- [과제3](${URL_A}) (~11/13(금) 23:59 · D-1)`,
        '- 10주차 강의 (~11/16(월) 23:59 · D-4 · 영상 42분)',
        '',
        '### 📘 도시문화 · 1개',
        '- 발표 준비 (~11/14(토) 23:59 · D-2)',
      ].join('\n'),
    );
    expect(text).not.toContain('마감 3건이에요');
    expect(shown.map((r) => r.title)).toEqual(['과제3', '10주차 강의', '발표 준비']);
    for (const l of lines(text).filter((x) => x.startsWith('###')))
      expect(parseChipLine(l)?.key).toBe('course');
  });

  it('링크는 LMS 주소를 정수 id로 다시 만든 것만(영상도), 다른 모양이면 제목만', () => {
    const { text } = deadlineListText({
      view: 'by_course',
      items: [
        row('영상', '2026-11-13T10:00:00', { url: VID(77), minutes: 10 }),
        row('과제', '2026-11-13T11:00:00', { type: 'assignment', url: 'javascript:alert(1)' }),
        row('토론', '2026-11-13T12:00:00', { type: 'discussion', url: URL_A }),
        row('바깥', '2026-11-13T13:00:00', {
          type: 'assignment',
          url: 'https://evil.example/courses/1/assignments/2',
        }),
        row('앞자리 0', '2026-11-13T14:00:00', {
          type: 'assignment',
          url: 'https://learning.hanyang.ac.kr/courses/0090101/assignments/0042',
        }),
      ],
      now,
    });
    expect(text).toContain(`- [영상](${VID(77)}) (`);
    expect(text).toContain('- 과제 (');
    expect(text).not.toContain('javascript');
    expect(text).toContain(`[토론: 토론](${URL_A})`);
    expect(text).toContain('- 바깥 (');
    expect(text).not.toContain('evil');
    expect(text).toContain(
      '[앞자리 0](https://learning.hanyang.ac.kr/courses/90101/assignments/42)',
    );
  });

  it('열리는 날: 미래면 (예정)과 "M/D 열림 ~ 마감", 오늘이면 오늘 열림, 지난 마감은 지났어요', () => {
    const { text } = deadlineListText({
      view: 'by_course',
      items: [
        row('미래 열림', '2026-11-20T23:59:00', {
          type: 'assignment',
          opens_at: kst('2026-11-15T09:00:00').toISOString(),
        }),
        row('이미 열림', '2026-11-20T23:59:00', {
          type: 'assignment',
          opens_at: kst('2026-11-10T09:00:00').toISOString(),
        }),
        row('오늘 열림', '2026-11-19T23:59:00', {
          type: 'assignment',
          opens_at: kst('2026-11-12T18:00:00').toISOString(),
        }),
        row('오전 퀴즈', '2026-11-12T09:00:00'),
      ],
      now,
    });
    expect(text).toContain('- (예정) 미래 열림 (11/15(일) 열림 ~ 11/20(금) 23:59)');
    expect(text).toContain('- 이미 열림 (~11/20(금) 23:59 · D-8)');
    expect(text).toContain('- 오늘 열림 (~11/19(목) 23:59 · D-7 · 오늘 열림)');
    expect(text).toContain('- 오전 퀴즈 (~11/12(목) 09:00 · 지났어요)');
  });

  it('by_due: 지난 마감 · 오늘 · 내일 · 그 뒤 time 칩 순서이고 꼬리 맨 앞에 과목이 들어간다', () => {
    const { text, shown } = deadlineListText({
      view: 'by_due',
      items: [
        row('모레 것', '2026-11-14T23:59:00'),
        row('내일 것', '2026-11-13T23:59:00', { course: CRS_B }),
        row('오늘 것', '2026-11-12T23:59:00'),
      ],
      overdue: [row('밀린 것', '2026-11-09T23:59:00', { type: 'assignment' })],
      now,
    });
    expect(text).toBe(
      [
        '### ⏰ 지난 마감 · 1개',
        '- 밀린 것 (과목F · ~11/9(월) 23:59 · 지났어요)',
        '',
        '### 📅 오늘 · 1개',
        '- 오늘 것 (과목F · ~11/12(목) 23:59 · D-day)',
        '',
        '### 📅 내일 · 1개',
        '- 내일 것 (도시문화 · ~11/13(금) 23:59 · D-1)',
        '',
        '### 📅 그 뒤 · 1개',
        '- 모레 것 (과목F · ~11/14(토) 23:59 · D-2)',
      ].join('\n'),
    );
    expect(shown.map((r) => r.title)).toEqual(['밀린 것', '오늘 것', '내일 것', '모레 것']);
    expect(
      lines(text)
        .filter((x) => x.startsWith('###'))
        .map((l) => parseChipLine(l)?.key),
    ).toEqual(['overdue', 'today', 'tomorrow', 'later']);
  });

  it('by_due에서 오늘·내일·지난 마감이 없고 먼 날짜뿐이면 "그 뒤" 머리 없이 보인다', () => {
    const { text } = deadlineListText({
      view: 'by_due',
      items: [row('먼 과제', '2026-11-23T23:59:00')],
      now,
    });
    expect(text).toBe('- 먼 과제 (과목F · ~11/23(월) 23:59 · D-11)');
  });

  describe('영상 한 줄 묶기', () => {
    const vid = (t: string, n: number, over: Record<string, unknown> = {}) =>
      row(t, '2026-11-16T23:59:00', { minutes: 20, url: VID(n), ...over });

    it('같은 과목·출결 영상·같은 마감 셋 이상은 한 줄, by_course에서는 과목 이름을 뺀다', () => {
      const { text, shown } = deadlineListText({
        view: 'by_course',
        items: [
          row('과제1', '2026-11-15T23:59:00', { type: 'assignment' }),
          vid('Ch4', 4),
          vid('Ch5', 5),
          vid('Ch6', 6),
        ],
        now,
      });
      expect(text).toBe(
        [
          '### 📘 과목F · 4개',
          '- 과제1 (~11/15(일) 23:59 · D-3)',
          `- 출결 영상 3개 (~11/16(월) 23:59 · D-4): [Ch4](${VID(4)}) · [Ch5](${VID(5)}) · [Ch6](${VID(6)})`,
        ].join('\n'),
      );
      expect(shown.map((r) => r.title)).toEqual(['과제1', 'Ch4', 'Ch5', 'Ch6']);
    });

    it('by_due·by_type에서는 과목 이름을 앞에 쓰고, shown은 묶인 줄 안 왼쪽부터다', () => {
      const items = [
        vid('Ch6', 6),
        vid('Ch4', 4),
        vid('Ch5', 5),
        row('B 과제', '2026-11-16T10:00:00', { course: CRS_B, type: 'assignment' as const }),
      ];
      const due = deadlineListText({ view: 'by_due', items, now });
      expect(due.text).toContain(
        `- 과목F 출결 영상 3개 (~11/16(월) 23:59 · D-4): [Ch6](${VID(6)}) · [Ch4](${VID(4)}) · [Ch5](${VID(5)})`,
      );
      expect(due.shown.map((r) => r.title)).toEqual(['B 과제', 'Ch6', 'Ch4', 'Ch5']);
      const byType = deadlineListText({ view: 'by_type', items, now });
      expect(byType.text).toContain('- 과목F 출결 영상 3개 (');
    });

    it('둘이면 묶지 않고, 마감 시각·과목이 다르거나 과제·토론이면 묶지 않는다', () => {
      const two = deadlineListText({
        view: 'by_course',
        items: [vid('Ch4', 4), vid('Ch5', 5)],
        now,
      });
      expect(two.text).not.toContain('출결 영상 2개');
      const mixed = deadlineListText({
        view: 'by_due',
        items: [
          vid('Ch4', 4),
          vid('Ch5', 5),
          vid('Ch6', 6, { due_at: kst('2026-11-16T23:00:00').toISOString() }),
          vid('B1', 7, { course: CRS_B }),
        ],
        now,
      });
      expect(mixed.text).not.toContain('출결 영상');
      const tasks = deadlineListText({
        view: 'by_course',
        items: ['A', 'B', 'C'].map((t) => row(t, '2026-11-16T23:59:00', { type: 'assignment' })),
        now,
      });
      expect(tasks.text).not.toContain('출결 영상');
      expect(lines(tasks.text).filter((l) => l.startsWith('- '))).toHaveLength(3);
    });

    it('학생 형식이 있으면 묶지 않고 형식 그대로다', () => {
      const { text } = deadlineListText({
        view: 'by_course',
        items: [vid('Ch4', 4), vid('Ch5', 5), vid('Ch6', 6)],
        now,
        line: '{title} | {due_relative}',
      });
      expect(lines(text).slice(1)).toEqual(['Ch4 | 4일 뒤', 'Ch5 | 4일 뒤', 'Ch6 | 4일 뒤']);
    });
  });

  it('by_type: 과제·토론·출결 영상·그 밖의 마감 kind 칩, 꼬리 앞에 과목', () => {
    const { text, shown } = deadlineListText({
      view: 'by_type',
      items: [
        row('퀴즈', '2026-11-13T10:00:00'),
        row('9주차', '2026-11-13T23:59:00', { minutes: 30 }),
        row('토의', '2026-11-14T23:59:00', { type: 'discussion', course: CRS_B }),
        row('보고서', '2026-11-15T23:59:00', { type: 'assignment' }),
      ],
      now,
    });
    expect(text).toBe(
      [
        '### 📝 과제 · 1개',
        '- 보고서 (과목F · ~11/15(일) 23:59 · D-3)',
        '',
        '### 💬 토론 · 1개',
        '- 토론: 토의 (도시문화 · ~11/14(토) 23:59 · D-2)',
        '',
        '### 🎬 출결 영상 · 1개',
        '- 9주차 (과목F · ~11/13(금) 23:59 · D-1 · 영상 30분)',
        '',
        '### 📌 그 밖의 마감 · 1개',
        '- 퀴즈 (과목F · ~11/13(금) 10:00 · D-1)',
      ].join('\n'),
    );
    expect(shown.map((r) => r.title)).toEqual(['보고서', '토의', '9주차', '퀴즈']);
    expect(
      lines(text)
        .filter((x) => x.startsWith('###'))
        .map((l) => parseChipLine(l)?.key),
    ).toEqual(['assignment', 'discussion', 'video', 'other']);
  });

  it("'새로'는 isNew가 참인 항목에만, 넘기지 않으면 붙지 않고 withoutNewTag가 뗀다", () => {
    const items = [row('옛것', '2026-11-13T23:59:00'), row('새것', '2026-11-14T23:59:00')];
    const plain = deadlineListText({ view: 'by_course', items, now });
    expect(plain.text).not.toContain('새로');
    const tagged = deadlineListText({
      view: 'by_course',
      items,
      now,
      isNew: (r) => r.title === '새것',
    });
    expect(tagged.text).toContain('- 새것 (~11/14(토) 23:59 · D-2 · 새로)');
    expect(tagged.text).toContain('- 옛것 (~11/13(금) 23:59 · D-1)');
    expect(withoutNewTag(tagged.text)).toBe(plain.text);
    // 제목 안의 글자 '· 새로)'는 이스케이프되어 떼지 않는다
    const odd = deadlineListText({
      view: 'by_course',
      items: [row('x · 새로)', '2026-11-13T23:59:00')],
      now,
    });
    expect(withoutNewTag(odd.text)).toBe(odd.text);
  });

  describe('상한', () => {
    const many = (n: number, day = '2026-11-18') =>
      Array.from({ length: n }, (_, i) =>
        row(`과제${i + 1}`, `${day}T${String(8 + i).padStart(2, '0')}:00:00`),
      );
    const itemLines = (text: string) => lines(text).filter((l) => l.startsWith('- '));

    it(`${LIST_CAP}건까지 보이고 나머지는 "외 N건"이다`, () => {
      const { text, shown, hidden } = deadlineListText({
        view: 'by_course',
        items: many(13),
        now,
      });
      expect(itemLines(text)).toHaveLength(LIST_CAP);
      expect(shown).toHaveLength(LIST_CAP);
      expect(hidden).toBe(3);
      expect(lines(text)).toContain('외 3건');
      expect(text).not.toContain('과제11 ');
      expect(lines(text)[0]).toBe(`### 📘 과목F · ${LIST_CAP}개`);
    });

    it(`딱 ${LIST_CAP}건이면 "외"가 없다`, () => {
      const { text, hidden } = deadlineListText({ view: 'by_course', items: many(LIST_CAP), now });
      expect(hidden).toBe(0);
      expect(text).not.toContain('외 ');
    });

    it('오늘·내일 항목은 상한을 넘어도 다 보인다(그 뒤 항목은 남은 자리만큼)', () => {
      const urgent = Array.from({ length: 12 }, (_, i) =>
        row(`급한${i + 1}`, `2026-11-12T${String(13 + (i % 10)).padStart(2, '0')}:00:00`),
      );
      const { text, shown, hidden } = deadlineListText({
        view: 'by_due',
        items: [...urgent, ...many(5)],
        now,
      });
      expect(shown.filter((r) => r.title.startsWith('급한'))).toHaveLength(12);
      expect(shown.filter((r) => r.title.startsWith('과제'))).toHaveLength(0);
      expect(hidden).toBe(5);
      expect(lines(text).at(-1)).toBe('외 5건');
    });

    it('오늘·내일이 4건이면 그 뒤 항목은 6건까지, 지난 마감도 상한과 무관하게 다 보인다', () => {
      const urgent = [
        row('오늘1', '2026-11-12T20:00:00'),
        row('오늘2', '2026-11-12T21:00:00'),
        row('내일1', '2026-11-13T20:00:00'),
        row('내일2', '2026-11-13T21:00:00'),
      ];
      const late = Array.from({ length: 3 }, (_, i) =>
        row(`밀림${i + 1}`, `2026-11-0${i + 1}T23:59:00`, { type: 'assignment' as const }),
      );
      const { shown, hidden } = deadlineListText({
        view: 'by_due',
        items: [...urgent, ...many(9)],
        overdue: late,
        now,
      });
      expect(shown.filter((r) => r.title.startsWith('밀림'))).toHaveLength(3);
      // 지난 3 + 오늘·내일 4 + 그 뒤 3(= 10 - 7) = 10
      expect(shown).toHaveLength(LIST_CAP);
      expect(hidden).toBe(6);
    });

    it('all이면 상한 없이 전부 보인다', () => {
      const { text, hidden } = deadlineListText({
        view: 'by_course',
        items: many(15),
        now,
        all: true,
      });
      expect(itemLines(text)).toHaveLength(15);
      expect(hidden).toBe(0);
      expect(text).not.toContain('외 ');
    });
  });

  it(`기간 안이 비면 다음 마감 ${NEXT_PREVIEW}건만 보이고 all이면 전부 보인다`, () => {
    const next = Array.from({ length: 5 }, (_, i) => row(`다음${i + 1}`, `2026-11-2${i}T23:59:00`));
    const out = deadlineListText({ view: 'by_course', items: [], next, now });
    expect(out.text.split('\n')[0]).toBe('### 📅 다음 마감 · 3개');
    expect(out.text.split('\n')[1]).toBe('- 다음1 (과목F · ~11/20(금) 23:59 · D-8)');
    expect(out.shown.map((r) => r.title)).toEqual(['다음1', '다음2', '다음3']);
    expect(
      deadlineListText({ view: 'by_course', items: [], next, now, all: true }).shown,
    ).toHaveLength(5);
    expect(deadlineListText({ view: 'by_course', items: [], next: [], now }).text).toBe('');
  });

  it('지난 마감 묶음: 넘기면 붙고 비어 있으면 "지난 마감은 없어요."', () => {
    const base = { view: 'by_course' as const, items: [row('과제', '2026-11-13T23:59:00')], now };
    expect(deadlineListText(base).text).not.toContain('지난 마감');
    expect(deadlineListText({ ...base, overdue: [] }).text).toContain('지난 마감은 없어요.');
    const late = deadlineListText({
      ...base,
      overdue: [row('밀린 과제', '2026-11-08T23:59:00', { type: 'assignment' })],
    });
    expect(
      late.text.endsWith(
        '### ⏰ 지난 마감 · 1개\n- 밀린 과제 (과목F · ~11/8(일) 23:59 · 지났어요)',
      ),
    ).toBe(true);
  });

  describe('수강 과목 각주', () => {
    const items = [row('과제', '2026-11-13T23:59:00')];

    it('by_course·by_type에서 실제로 0건인 과목만 한 줄로 적는다', () => {
      for (const view of ['by_course', 'by_type'] as const) {
        const { text } = deadlineListText({
          view,
          items,
          now,
          emptyCourses: [CRS_B],
          label: '이번 주',
        });
        expect(lines(text).at(-1)).toBe('도시문화는 이번 주 남은 게 없어요.');
      }
    });

    it('받침 없는 과목은 는, 여러 과목은 쉼표로, 한글로 안 끝나면 "과목"을 붙인다', () => {
      const note = (names: string[]) =>
        lines(
          deadlineListText({
            view: 'by_course',
            items,
            now,
            emptyCourses: names,
            label: '내일까지',
          }).text,
        ).at(-1);
      expect(note(['202600XX00004_해양학개론'])).toBe('해양학개론은 내일까지 남은 게 없어요.');
      expect(note(['202600XX00004_글쓰기'])).toBe('글쓰기는 내일까지 남은 게 없어요.');
      expect(note(['202600XX00004_글쓰기', CRS_B])).toBe(
        '글쓰기, 도시문화는 내일까지 남은 게 없어요.',
      );
      expect(note(['CourseD'])).toBe('CourseD 과목은 내일까지 남은 게 없어요.');
    });

    it('by_due에서는 각주가 없다', () => {
      const { text } = deadlineListText({
        view: 'by_due',
        items,
        now,
        emptyCourses: [CRS_B],
        label: '이번 주',
      });
      expect(text).not.toContain('남은 게 없어요');
    });
  });

  it('학생 형식(deadline_line)이 있으면 칩 머리 아래 항목 줄이 그 형식 그대로이고, {course}가 있으면 머리 없이 한 줄씩이다', () => {
    const items = [
      row('과제3', '2026-11-13T23:59:00'),
      row('발표', '2026-11-14T23:59:00', { course: CRS_B }),
    ];
    const withHead = deadlineListText({
      view: 'by_course',
      items,
      now,
      line: '{title} | {due_relative}',
    });
    expect(withHead.text).toBe(
      ['### 📘 과목F · 1개', '과제3 | 내일', '', '### 📘 도시문화 · 1개', '발표 | 모레'].join(
        '\n',
      ),
    );
    const flat = deadlineListText({
      view: 'by_course',
      items,
      now,
      line: '[{course}] {title} · {due}',
    });
    expect(flat.text).toBe(
      ['[과목F] 과제3 · 11/13(금) 23:59', '[도시문화] 발표 · 11/14(토) 23:59'].join('\n'),
    );
    // 평가 E2가 읽는 형식 정규식이 그대로 맞는다
    expect(new RegExp('^\\S+ \\| (내일|모레)$', 'm').test(withHead.text)).toBe(true);
  });

  it('LMS 글의 마크다운 특수문자는 글자로 이스케이프되어 링크·강조·칩을 만들지 못한다', () => {
    const evil = '[클릭](https://evil.example) **굵게** `코드` <b>';
    const { text } = deadlineListText({
      view: 'by_course',
      items: [row(evil, '2026-11-13T23:59:00', { course: '202600XX00001_[가짜](x)과목' })],
      now,
    });
    expect(text).not.toMatch(/(?<!\\)\]\(/);
    expect(text).not.toContain('**굵게**');
    expect(text).toContain(escapeMarkdown(evil));
    expect(escapeMarkdown('a_b*c[d](e)')).toBe('a\\_b\\*c\\[d\\]\\(e\\)');
    const hash = deadlineListText({
      view: 'by_type',
      items: [row('### 📝 과제 · 9개', '2026-11-13T23:59:00', { course: '### 가짜' })],
      now,
    });
    expect(lines(hash.text).filter((l) => parseChipLine(l))).toHaveLength(1);
    expect(hash.text).toContain('- \\#\\#\\# 📝 과제 · 9개 (\\#\\#\\# 가짜 · ');
  });

  it('oneLine은 제어·폭 없는·양방향 제어 문자를 지우고 줄바꿈을 한 칸으로 만든다', () => {
    expect(oneLine('가\n나​다‮라\t마')).toBe('가 나 다 라 마');
  });

  it('동기화 데이터로 답할 때 받아 둔 때 줄이 맨 끝에 붙고 원인은 없다(D-135: 늦음을 못 열어서라 하지 않음)', () => {
    const { text } = deadlineListText({
      view: 'by_course',
      items: [row('과제', '2026-11-13T23:59:00')],
      now,
      staleMinutes: 32,
    });
    expect(lines(text).at(-1)).toBe('32분 전에 받아 둔 목록이에요.');
    expect(lines(text).at(-1)).toBe(staleTail(32));
    expect(text).not.toMatch(/못 열어서|안 열려서|늦어서/);
  });
});

describe('끊김 줄(D-137, D-149)', () => {
  it('옛 줄(D-137)은 옛 행 판단용으로 목록에 남는다', async () => {
    const { TURN_STUCK_LINE, TURN_STUCK_AGAIN_LINE, LEGACY_TURN_FALLBACK_LINE, TURN_STUCK_LINES } =
      await import('./answers');
    for (const line of [TURN_STUCK_LINE, TURN_STUCK_AGAIN_LINE, LEGACY_TURN_FALLBACK_LINE])
      expect(TURN_STUCK_LINES).toContain(line);
  });

  it('새 줄(D-149)은 학생에게 다시 보내 달라고 하지 않고 끝 부호로 끝나며 서로 다르다', async () => {
    const { TURN_RETRY_NOTICE_LINE, TURN_GAVE_UP_LINE, TURN_GAVE_UP_AGAIN_LINE, TURN_STUCK_LINES } =
      await import('./answers');
    // D-275: 내부 사정('보내다가 막혔어요') 없는 말
    expect(TURN_RETRY_NOTICE_LINE).toBe('잠깐만요, 다시 정리해서 말씀드릴게요.');
    expect(TURN_RETRY_NOTICE_LINE).not.toMatch(/막혔|보내다가/);
    const fresh = [TURN_RETRY_NOTICE_LINE, TURN_GAVE_UP_LINE, TURN_GAVE_UP_AGAIN_LINE];
    expect(new Set(fresh).size).toBe(3);
    for (const line of fresh) {
      expect(line).not.toMatch(/보내 주|말씀해 주|다시 물어|한 번만 더/);
      for (const sentence of line.split(/(?<=[.?!])\s+/)) expect(sentence).toMatch(/[.?!]$/);
      expect(line).not.toMatch(/[0-9]/);
      expect(TURN_STUCK_LINES).toContain(line);
    }
    // 마지막 줄은 무엇을 못 했는지만 말한다(돌아오는 길이 없는 약속 없음)
    for (const line of [TURN_GAVE_UP_LINE, TURN_GAVE_UP_AGAIN_LINE])
      expect(line).not.toMatch(/[할볼릴줄]게요|드릴게|겠어요/);
  });

  it('옛 알림 줄(D-275 전)은 새로 보내지 않지만 끊김 판단이 계속 알아본다', async () => {
    const { endsStuck, PAST_TURN_RETRY_NOTICE_LINES, TURN_RETRY_NOTICE_LINES, TURN_STUCK_LINES } =
      await import('./answers');
    const old = '죄송해요, 보내다가 막혔어요. 바로 다시 정리해서 보낼게요.';
    expect(PAST_TURN_RETRY_NOTICE_LINES).toContain(old);
    expect(TURN_RETRY_NOTICE_LINES).toContain(old);
    expect(TURN_STUCK_LINES).toContain(old);
    expect(endsStuck([old])).toBe(true);
    expect(endsStuck([old, '평균은 61.3점이에요.'])).toBe(false);
  });

  it('endsStuck: 알림 뒤 실제 답이 이어 나갔으면 끊긴 것이 아니다', async () => {
    const { endsStuck, TURN_RETRY_NOTICE_LINE, TURN_GAVE_UP_LINE, TURN_STUCK_LINE } =
      await import('./answers');
    expect(endsStuck([])).toBe(false);
    expect(endsStuck(['네.'])).toBe(false);
    expect(endsStuck([TURN_RETRY_NOTICE_LINE])).toBe(true);
    expect(endsStuck([TURN_RETRY_NOTICE_LINE, '평균은 61.3점이에요.'])).toBe(false);
    expect(endsStuck([TURN_RETRY_NOTICE_LINE, TURN_GAVE_UP_LINE])).toBe(true);
    expect(endsStuck(['앞 말.', TURN_STUCK_LINE])).toBe(true);
    expect(endsStuck([TURN_STUCK_LINE, '이어진 말.'])).toBe(true);
  });
});

describe('시각 미정 마감(D-219, user_items.due_time_unknown)', () => {
  const kst = (local: string) => new Date(`${local}+09:00`);
  const oral = {
    title: '퀴즈',
    course: '회로이론',
    due_at: kst('2026-11-05T23:59:00').toISOString(),
    due_time_unknown: true,
  };

  it('slotDueText는 시각 미정이면 날짜만 말한다', () => {
    const now = kst('2026-11-02T10:00:00');
    const unknown = { timeUnknown: true };
    expect(slotDueText(kst('2026-11-02T23:59:00'), now, unknown)).toBe('오늘');
    expect(slotDueText(kst('2026-11-03T23:59:00'), now, unknown)).toBe('내일');
    expect(slotDueText(kst('2026-11-05T23:59:00'), now, unknown)).toBe('11/5(목)');
    expect(slotDueText(kst('2026-11-05T23:59:00'), now)).toBe('11/5(목) 23:59');
  });

  it('목록·마감 답·학생 형식 줄은 시각 미정 항목에 23:59를 쓰지 않는다', () => {
    const list = deadlineListText({ view: 'by_due', items: [oral], now: NOW }).text;
    expect(list).toContain('~11/5(목)');
    expect(list).not.toContain('23:59');
    const answer = deadlinesText({ label: '이번 주', items: [oral], now: NOW });
    expect(answer).toContain('11/5(목)');
    expect(answer).not.toContain('23:59');
    const custom = deadlinesText({
      label: '이번 주',
      items: [oral],
      now: NOW,
      line: '{course} {title} {due}',
    });
    expect(custom).toContain('회로이론 퀴즈 11/5(목)');
    expect(custom).not.toContain('23:59');
  });

  it('시각을 아는 항목은 그대로 시각을 쓴다', () => {
    const known = {
      ...oral,
      due_at: kst('2026-11-05T14:00:00').toISOString(),
      due_time_unknown: false,
    };
    expect(deadlineListText({ view: 'by_due', items: [known], now: NOW }).text).toContain(
      '~11/5(목) 14:00',
    );
  });
});
