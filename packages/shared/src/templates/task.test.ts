import { describe, expect, it } from 'vitest';
import { DEMO_TASK_REPLY, taskAcceptedText } from './task';

describe('일 맡김 확인 템플릿 (D-52)', () => {
  it('짧은 해요체 문장 하나이고 목표를 되풀이하지 않는다', () => {
    const text = taskAcceptedText();
    expect(text).toBe('네, 바로 볼게요.');
    expect(text).not.toMatch(/\n|맡|작업|에이전트|카드|습니다|어디까지/);
  });
});

describe('체험 모드 작업 거부 템플릿 (D-114)', () => {
  it('한 줄 해요체이고 체험 모드임을 말한다', () => {
    expect(DEMO_TASK_REPLY).toBe('체험 모드에서는 웹 작업을 맡길 수 없어요.');
    expect(DEMO_TASK_REPLY).not.toMatch(/\n|습니다/);
  });
});
