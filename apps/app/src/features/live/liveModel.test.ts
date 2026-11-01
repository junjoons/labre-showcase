import { describe, expect, it } from 'vitest';
import { MOCK_LIVE_HTML, agentRunning, nextMode, webviewTouchable } from './liveModel';

describe('라이브 뷰 모델', () => {
  it('기본은 보기 전용이고 에이전트가 돈다', () => {
    expect(webviewTouchable('watch')).toBe(false);
    expect(agentRunning('watch')).toBe(true);
  });
  it('내가 할게로 전환하면 조작 가능하고 에이전트는 멈춘다', () => {
    const m = nextMode('watch');
    expect(m).toBe('mine');
    expect(webviewTouchable(m)).toBe(true);
    expect(agentRunning(m)).toBe(false);
  });
  it('다시 누르면 보기 전용으로 돌아간다', () => {
    expect(nextMode('mine')).toBe('watch');
  });
  it('목 HTML의 입력값은 항상 가려진다', () => {
    expect(MOCK_LIVE_HTML).toContain('type="password"');
    expect(MOCK_LIVE_HTML).not.toMatch(/value="(?!•+")/);
  });
});
