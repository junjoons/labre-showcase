import { describe, expect, it } from 'vitest';
import { dateText, deadlinesText, noticesText, orderDeadlines, unsupportedText } from './answers';
import { resolveDay } from '../date/relative';

const NOW = new Date('2026-11-02T03:00:00Z'); // 11/2(월) 12:00 서울

describe('마감 답 템플릿: 과제·토론 (D-73)', () => {
  const URL_A = 'https://learning.hanyang.ac.kr/courses/90101/assignments/5001';
  const typed = (over: Record<string, unknown>) => ({
    title: '[가상] 에세이',
    due_at: '2026-11-05T14:59:00Z',
    course: '202600XX00001_[가상]과목A',
    type: 'assignment' as const,
    ...over,
  });

  it('과제는 영상과 같은 묶음에 같은 꼴이고, 주소가 있으면 줄 끝에 붙는다', () => {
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
        '[[가상]과목A]',
        '[가상] 9주차 강의 · 11/4(수) 23:59 · 영상 30분',
        `[가상] 에세이 · 11/5(목) 23:59 · ${URL_A}`,
      ].join('\n'),
    );
  });

  it('토론은 "토론:"을 붙이고 제목은 그대로, 영상 길이는 영상만 보인다', () => {
    const text = deadlinesText({
      label: '이번 주',
      items: [typed({ type: 'discussion', title: '[가상] 3주차 토론', minutes: 12 })],
      now: NOW,
    });
    expect(text.split('\n').at(-1)).toBe('토론: [가상] 3주차 토론 · 11/5(목) 23:59');
  });

  it('열리는 날이 미래면 "M/D(요일) 시작 ~ M/D(요일) HH:MM 마감", 지났으면 마감만', () => {
    const future = deadlinesText({
      label: '다음 달',
      items: [typed({ opens_at: '2026-11-15T15:00:00Z', due_at: '2026-12-17T14:59:00Z' })],
      now: NOW,
    });
    expect(future.split('\n').at(-1)).toBe('[가상] 에세이 · 11/16(월) 시작 ~ 12/17(목) 23:59 마감');
    const past = deadlinesText({
      label: '이번 주',
      items: [typed({ opens_at: '2026-11-01T15:00:00Z' })],
      now: NOW,
    });
    expect(past.split('\n').at(-1)).toBe('[가상] 에세이 · 11/5(목) 23:59');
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
        '[[가상]과목A]',
        '[가상] 에세이 · 11/5(목) 23:59',
        '',
        '지난 마감 1건이에요.',
        '',
        '[[가상]과목A]',
        '[가상] 과제2 · 10/30(금) 23:59 · 지났어요',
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

describe('마감 답 템플릿(D-55, 학생이 준 형식)', () => {
  const row = (title: string, due_at: string, course?: string, minutes?: number) => ({
    title,
    due_at,
    ...(course ? { course } : {}),
    ...(minutes ? { minutes } : {}),
  });

  it('첫 줄은 기간 답, 빈 줄 뒤 과목별 묶음, 항목은 "제목 · M/D(요일) HH:MM · 영상 N분"', () => {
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
        '[과목B]',
        'Ch21 과제 · 11/3(화) 14:00',
        'Ch22 영상 · 11/3(화) 23:59 · 영상 18분',
        '',
        '[과목D]',
        '3주차 강의 · 11/3(화) 23:59 · 영상 32분',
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
      '오늘 마감 2건이에요.\n\n[A]\n퀴즈 · 11/2(월) 09:00 · 지났어요\n과제 · 11/2(월) 23:59',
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
    expect(lines.filter((l) => l.includes(' · '))).toHaveLength(5);
    expect(lines[2]).toBe('[과목D]');
    expect(text).not.toMatch(/과제5|과제6/);
  });

  it('5건까지만 보이고 나머지 수를 쓴다(개수 줄은 전체)', () => {
    const items = Array.from({ length: 8 }, (_, i) => row(`과제${i}`, '2026-11-05T00:00:00Z', 'A'));
    const lines = deadlinesText({ label: '이번 주', items, now: NOW }).split('\n');
    expect(lines[0]).toBe('이번 주 마감 8건이에요.');
    expect(lines.filter((l) => l.includes(' · '))).toHaveLength(5);
    expect(lines.at(-1)).toBe('외 3건');
  });

  it('과목을 모르는 항목은 묶음 제목 없이 맨 뒤에 둔다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('퀴즈', '2026-11-02T14:59:00Z'), row('과제', '2026-11-02T10:00:00Z', 'A')],
      now: NOW,
    });
    expect(text).toBe(
      '오늘 마감 2건이에요.\n\n[A]\n과제 · 11/2(월) 19:00\n\n퀴즈 · 11/2(월) 23:59',
    );
  });

  it('새 조회가 실패해 동기화 데이터로 답하면 "N분 전 기준"을 적는다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('과제', '2026-11-02T14:59:00Z', 'A')],
      now: NOW,
      staleMinutes: 32,
    });
    expect(text.split('\n').at(-1)).toBe('지금은 LMS를 못 열어서 32분 전 기준이에요.');
  });

  it('모델이 쓰는 말이 아니라 템플릿이다: 마크다운 기호가 없다', () => {
    const text = deadlinesText({
      label: '오늘',
      items: [row('과제', '2026-11-02T14:59:00Z', 'A')],
      now: NOW,
    });
    expect(text).not.toMatch(/\*\*|^#|^\d+\. /m);
  });
});

describe('범위 밖 요청 답(D-55)', () => {
  it('짧은 한 마디이고 날짜·숫자가 없고, 지킬 수 없는 약속이 없다(D-56)', () => {
    expect(unsupportedText()).toBe('그건 아직 못 해요.');
    expect(unsupportedText()).not.toMatch(/나중에|넣을게요|게요$/);
  });
});

describe('공지 답 템플릿', () => {
  it('제목과 링크를 그대로 싣는다', () => {
    expect(
      noticesText([
        { title: '장학 안내', url: 'https://example.com/n' },
        { title: '특강', url: null },
      ]),
    ).toBe('찾은 공지예요\n- 장학 안내 https://example.com/n\n- 특강');
  });

  it('없으면 해요체로 쓴다', () => {
    expect(noticesText([])).toBe('맞는 공지를 찾지 못했어요');
  });
});

describe('날짜 카드 템플릿(D-50)', () => {
  const SUN = new Date('2026-11-08T03:00:00Z');
  it.each([
    ['다음 주 화요일', '다음 주 화요일은 11월 10일이에요'],
    ['내일', '내일은 11월 9일 월요일이에요'],
    ['모레', '모레는 11월 10일 화요일이에요'],
    ['오늘', '오늘은 11월 8일 일요일이에요'],
  ])('%s → %s', (expr, text) => {
    expect(dateText(resolveDay(expr, SUN)!)).toBe(text);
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

  it('{course}가 없으면 묶음 머리는 그대로 두고, 빈 값의 구분자와 괄호는 지운다', () => {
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
        '[과목B]',
        'Ch21 과제 | 내일',
        '',
        '[과목D]',
        '(영상) 3주차 강의 | 내일',
      ].join('\n'),
    );
  });

  it('지난 마감은 {due_relative}가 지났어요, 허용되지 않은 형식이면 기본 형식', () => {
    const past = [{ title: '퀴즈', due_at: '2026-11-02T00:00:00Z', course: 'A' }];
    expect(
      deadlinesText({ label: '오늘', items: past, now: NOW, line: '{title} - {due_relative}' }),
    ).toBe('오늘 마감 1건이에요.\n\n[A]\n퀴즈 - 지났어요');
    expect(deadlinesText({ label: '오늘', items: past, now: NOW, line: '{title} 꼭 해' })).toBe(
      deadlinesText({ label: '오늘', items: past, now: NOW }),
    );
  });
});
