import { describe, expect, it } from 'vitest';
import { taskAcceptedText } from './task';

describe('일 시작 안내 템플릿', () => {
  it('목표 첫 줄로 해요체 안내를 쓰고 내부 용어는 싣지 않는다', () => {
    const text = taskAcceptedText({ goal: '과목D 출결 확인\n[첨부 파일 id=x]' });
    expect(text).toBe(
      '바로 볼게요: 과목D 출결 확인\n어디까지 했는지 여기서 계속 보여 드릴게요',
    );
    expect(text).not.toMatch(/맡|작업|에이전트|카드|습니다/);
  });

  it('긴 목표는 줄인다', () => {
    const text = taskAcceptedText({ goal: '가'.repeat(100) });
    expect(text.split('\n')[0]).toBe(`바로 볼게요: ${'가'.repeat(39)}…`);
  });

  it('목표가 비면 부탁하신 일이라고 쓴다', () => {
    expect(taskAcceptedText({ goal: null })).toContain('바로 볼게요: 부탁하신 일');
  });

  it('목표에 내부 id가 끼어 있어도 안내에는 싣지 않는다', () => {
    const text = taskAcceptedText({ goal: '<가림:uuid-1> 출결 확인' });
    expect(text).not.toMatch(/[0-9a-f]{8}-/);
    expect(text.split('\n')[0]).toBe('바로 볼게요: 출결 확인');
  });
});
