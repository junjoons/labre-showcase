import { describe, expect, it } from 'vitest';
import type { DeadlineItem } from '../../data/types';
import { deadlineSub, itemBadge, rowSub, todoWithoutTitle } from './deadlineSub';

const base: DeadlineItem = {
  id: 'x',
  title: '가짜 과제',
  course: '가짜과목',
  ymd: '2026-03-06',
  time: '23:59',
  source: 'LMS',
  tag: '일반',
  todo: '가짜 과제',
  why: '',
  originalUrl: 'https://lms.example.com/x',
  confidence: 1,
};
/** 3/4(수) 서울 오후 2시 */
const NOW = new Date('2026-03-04T14:00:00+09:00');

describe('rowSub·itemBadge (이번 주 행, D-74)', () => {
  it('토론은 "토론" 표지, 과제·영상·기존 항목은 표지 없음', () => {
    expect(itemBadge({ ...base, itemKind: 'discussion' })).toBe('토론');
    expect(itemBadge({ ...base, itemKind: 'assignment' })).toBeNull();
    expect(itemBadge({ ...base, itemKind: 'video' })).toBeNull();
    expect(itemBadge(base)).toBeNull();
  });
  it('열리는 날이 미래면 "M/D(요일) 시작 ~ M/D(요일) HH:MM 마감"', () => {
    const row = { ...base, itemKind: 'assignment' as const, opensAt: '2026-03-04T15:00:00Z' };
    expect(rowSub(row, NOW)).toBe('3/5(목) 시작 ~ 3/6(금) 23:59 마감');
  });
  it('열리는 날이 지났으면 지금처럼 시각만', () => {
    const row = { ...base, itemKind: 'discussion' as const, opensAt: '2026-03-01T00:00:00Z' };
    expect(rowSub(row, NOW)).toBe('23:59');
  });
  it('영상 길이는 영상 행만 붙는다', () => {
    expect(rowSub({ ...base, itemKind: 'video', minutes: 52 }, NOW)).toBe('23:59 · 영상 52분');
    expect(rowSub({ ...base, itemKind: 'assignment', minutes: 52 }, NOW)).toBe('23:59');
  });
  it('시각 미정이면 날짜만: 시각(23:59)을 말하지 않는다', () => {
    const u = { ...base, todo: '퀴즈', timeUnknown: true };
    expect(rowSub(u, NOW)).toBe('퀴즈');
    expect(rowSub(u, NOW, false)).toBe('퀴즈');
    const opens = { ...u, itemKind: 'assignment' as const, opensAt: '2026-03-04T15:00:00Z' };
    expect(rowSub(opens, NOW)).toBe('3/5(목) 시작 ~ 3/6(금) 마감');
  });
  it('기존 항목은 시각 · 할 일 그대로', () => {
    expect(rowSub({ ...base, todo: '파일 제출' }, NOW)).toBe('23:59 · 파일 제출');
  });
});

describe('todoWithoutTitle', () => {
  it('제목과 같으면 비운다', () => {
    expect(todoWithoutTitle('과제A_10주_실습', '과제A_10주_실습')).toBe('');
  });
  it('공백·대소문자만 다른 같은 문자열도 비운다', () => {
    expect(todoWithoutTitle(' Lab  Report 3 ', 'lab report 3')).toBe('');
  });
  it('제목이 일부로 들어 있으면 그 부분만 뺀다', () => {
    expect(todoWithoutTitle('과제A_10주_실습 제출', '과제A_10주_실습')).toBe('제출');
    expect(todoWithoutTitle('제출: 과제A_10주_실습', '과제A_10주_실습')).toBe('제출');
    expect(todoWithoutTitle('과제A_10주_실습 · 파일 제출', '과제A_10주_실습')).toBe(
      '파일 제출',
    );
  });
  it('다른 문구는 그대로 둔다', () => {
    expect(todoWithoutTitle('파일 제출', '전자기학 과제 1')).toBe('파일 제출');
  });
  it('제목이 비어 있으면 그대로 둔다', () => {
    expect(todoWithoutTitle('파일 제출', '')).toBe('파일 제출');
  });
});

describe('deadlineSub', () => {
  it('제목을 되풀이하면 시각만 남는다', () => {
    expect(deadlineSub('23:59', '과제A_10주_실습', '과제A_10주_실습')).toBe('23:59');
  });
  it('아니면 시각 · 할 일', () => {
    expect(deadlineSub('23:59', '파일 제출', '전자기학 과제 1')).toBe('23:59 · 파일 제출');
  });
});
