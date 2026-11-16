import { describe, expect, it } from 'vitest';
import { LMS_ORIGIN, lmsLink } from './links';

describe('카드·자리 링크는 LMS 주소를 정수 id로 다시 만든 것만(D-196)', () => {
  it('과목·종류·항목 정수 id만 읽어 LMS_ORIGIN 아래에 다시 만든다', () => {
    expect(LMS_ORIGIN).toBe('https://learning.hanyang.ac.kr');
    expect(lmsLink('https://learning.hanyang.ac.kr/courses/90101/assignments/5001')).toBe(
      'https://learning.hanyang.ac.kr/courses/90101/assignments/5001',
    );
    expect(lmsLink('https://learning.hanyang.ac.kr/courses/007/discussion_topics/0042')).toBe(
      'https://learning.hanyang.ac.kr/courses/7/discussion_topics/42',
    );
    expect(lmsLink('https://learning.hanyang.ac.kr/courses/1/modules/items/2')).toBe(
      'https://learning.hanyang.ac.kr/courses/1/modules/items/2',
    );
  });

  it.each([
    null,
    undefined,
    '',
    'https://evil.example/courses/1/assignments/2',
    'https://learning.hanyang.ac.kr.evil.example/courses/1/assignments/2',
    'http://learning.hanyang.ac.kr/courses/1/assignments/2',
    'https://learning.hanyang.ac.kr/courses/1/assignments/2?x=javascript:alert(1)',
    'https://learning.hanyang.ac.kr/courses/1/assignments/2#frag',
    'https://learning.hanyang.ac.kr/courses/1/assignments/2/',
    'https://learning.hanyang.ac.kr/courses/1/files/2',
    'https://learning.hanyang.ac.kr/courses/1/modules/2',
    'https://learning.hanyang.ac.kr/courses/1234567890123/assignments/2',
    'https://learning.hanyang.ac.kr/courses/-1/assignments/2',
    ' https://learning.hanyang.ac.kr/courses/1/assignments/2',
    'https://learning.hanyang.ac.kr/courses/1/assignments/2\n',
    'javascript:alert(1)',
    'https://learning.hanyang.ac.kr/courses/1/assignments/2)](https://evil.example',
  ])('%s는 링크가 아니다', (url) => {
    expect(lmsLink(url)).toBeNull();
  });
});
