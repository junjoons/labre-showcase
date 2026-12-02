import { describe, expect, it } from 'vitest';
import * as model from './liveModel';
import {
  MOCK_LIVE_FIELDS,
  agentRunning,
  liveControls,
  liveNavAllowed,
  nextMode,
  webviewTouchable,
} from './liveModel';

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
  it('목 화면의 입력값은 항상 가려진다', () => {
    expect(MOCK_LIVE_FIELDS.every((f) => /^•+$/.test(f.value))).toBe(true);
  });
});

describe('liveControls(D-262)', () => {
  it('볼 화면이 없으면 빈 상자와 내가 할게가 없다', () => {
    expect(liveControls({ screen: false, running: true })).toEqual({
      box: false,
      takeOver: false,
      stop: true,
      sheet: true,
    });
  });
  it('진행 중도 아니면 중지도 없고 시트가 없다(안내 한 줄과 뒤로 가기만)', () => {
    expect(liveControls({ screen: false, running: false })).toEqual({
      box: false,
      takeOver: false,
      stop: false,
      sheet: false,
    });
  });
  it('살아 있는 화면이면 지금처럼 화면·중지·내가 할게', () => {
    expect(liveControls({ screen: true, running: true })).toEqual({
      box: true,
      takeOver: true,
      stop: true,
      sheet: true,
    });
  });
  it('목 라이브 뷰에 단계 목록 데이터가 없다', () => {
    expect('MOCK_LIVE_STEPS' in model).toBe(false);
  });
});

describe('liveNavAllowed', () => {
  it('맨 위 창은 Kernel 호스트만, 하위 프레임은 about:blank·srcdoc도', () => {
    expect(liveNavAllowed('https://evil.example/', true)).toBe(false);
    expect(liveNavAllowed('about:blank', true)).toBe(false);
    expect(liveNavAllowed('https://p.kernel.sh:8443/browser/live', true)).toBe(true);
    expect(liveNavAllowed('about:blank', false)).toBe(true);
    expect(liveNavAllowed('about:srcdoc', false)).toBe(true);
    expect(liveNavAllowed('https://evil.example/', false)).toBe(false);
  });
});
