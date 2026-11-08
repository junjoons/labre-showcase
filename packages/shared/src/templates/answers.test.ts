import { describe, expect, it } from 'vitest';
import { deadlinesText, noticesText } from './answers';

const NOW = new Date('2026-11-02T03:00:00Z'); // 11/2(월) 12:00 서울

describe('마감 답 템플릿', () => {
  it('날짜는 DB due_at에서 계산하고 번호를 붙인다', () => {
    const text = deadlinesText(
      [
        { title: '과제 1', due_at: '2026-11-05T00:00:00Z' },
        { title: '퀴즈', due_at: '2026-11-03T14:59:00Z' },
      ],
      NOW,
    );
    expect(text).toBe('남은 마감이에요\n1. 11/5(목) 과제 1\n2. 11/3(화) 퀴즈');
  });

  it('없으면 해요체로 없다고 쓴다', () => {
    expect(deadlinesText([], NOW)).toBe('앞으로 남은 마감이 없어요');
  });

  it('많으면 자르고 나머지 수를 쓴다', () => {
    const items = Array.from({ length: 12 }, (_, i) => ({
      title: `과제${i}`,
      due_at: '2026-11-05T00:00:00Z',
    }));
    const lines = deadlinesText(items, NOW).split('\n');
    expect(lines).toHaveLength(12);
    expect(lines.at(-1)).toBe('외 2건');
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
