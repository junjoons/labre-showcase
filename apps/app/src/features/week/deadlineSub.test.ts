import { describe, expect, it } from 'vitest';
import { deadlineSub, todoWithoutTitle } from './deadlineSub';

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
