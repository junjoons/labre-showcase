import { describe, expect, it } from 'vitest';
import { EXAM_MATERIALS, copyConfirmText, linksToCopy } from './examModel';

describe('시험 범위 자료', () => {
  it('주차별 강의자료 7개를 보여준다', () => {
    expect(EXAM_MATERIALS).toHaveLength(7);
    expect(EXAM_MATERIALS[0]?.week).toBe(1);
  });

  it('링크 모두 복사는 자료 링크 전부를 줄바꿈으로 잇는다', () => {
    const text = linksToCopy(EXAM_MATERIALS);
    expect(text.split('\n')).toHaveLength(7);
  });

  it('복사 후 확인 문구는 링크 개수를 보인다', () => {
    expect(copyConfirmText(7)).toBe('링크 7개를 복사했어요');
  });
});
