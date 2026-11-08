import { describe, expect, it } from 'vitest';
import { taskAcceptedText } from './task';

describe('일 맡김 확인 템플릿 (D-52)', () => {
  it('짧은 해요체 문장 하나이고 목표를 되풀이하지 않는다', () => {
    const text = taskAcceptedText();
    expect(text).toBe('네, 바로 볼게요.');
    expect(text).not.toMatch(/\n|맡|작업|에이전트|카드|습니다|어디까지/);
  });
});
