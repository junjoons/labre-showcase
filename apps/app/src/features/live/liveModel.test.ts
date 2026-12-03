import { describe, expect, it } from 'vitest';
import * as model from './liveModel';
import {
  KEYBOARD_FOCUS_JS,
  MOCK_LIVE_FIELDS,
  TAP_FOCUS_JS,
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

type Fake = { click: number; focus: number; focusOpts?: unknown };
function fakeDocument(buttonTexts: string[], hasInput: boolean) {
  const f: Fake = { click: 0, focus: 0 };
  const buttons = buttonTexts.map((t) => ({
    textContent: t,
    getAttribute: () => null,
    click: () => void (f.click += 1),
  }));
  const input = {
    focus: (o?: unknown) => {
      f.focus += 1;
      f.focusOpts = o;
    },
  };
  const listeners: Record<string, (e?: unknown) => void> = {};
  const doc = {
    querySelectorAll: (sel: string) =>
      sel.includes('textarea') ? (hasInput ? [input] : []) : buttons,
    addEventListener: (type: string, fn: (e?: unknown) => void) => void (listeners[type] = fn),
  };
  return { doc, f, listeners };
}
const run = (js: string, doc: unknown, win: object = {}) =>
  new Function('document', 'window', 'js', 'return eval(js);')(doc, win, js);

describe('키보드 포커스 스크립트(D-331)', () => {
  it('Keyboard 버튼 클릭 분기와 입력칸 focus 분기가 둘 다 있고 true로 끝난다', () => {
    expect(KEYBOARD_FOCUS_JS).toMatch(/keyboard/i);
    expect(KEYBOARD_FOCUS_JS).toContain('.click()');
    expect(KEYBOARD_FOCUS_JS).toContain('textarea');
    expect(KEYBOARD_FOCUS_JS).toContain('preventScroll');
    expect(KEYBOARD_FOCUS_JS.trim().endsWith('true;')).toBe(true);
  });
  it('값을 읽거나 밖으로 내보내는 코드가 없다', () => {
    for (const js of [KEYBOARD_FOCUS_JS, TAP_FOCUS_JS]) {
      for (const bad of [
        '.value',
        'innerText',
        'postMessage',
        'fetch',
        'XMLHttpRequest',
        "addEventListener('key",
        "addEventListener('input",
        'console',
      ])
        expect(js).not.toContain(bad);
    }
  });
  it('TAP_FOCUS_JS는 touchend 캡처 리스너를 한 번만 등록한다', () => {
    expect(TAP_FOCUS_JS).toContain("'touchend'");
    const { doc, f, listeners } = fakeDocument([], true);
    const win: Record<string, unknown> = {};
    run(TAP_FOCUS_JS, doc, win);
    expect(typeof listeners.touchend).toBe('function');
    const first = listeners.touchend;
    run(TAP_FOCUS_JS, doc, win);
    expect(listeners.touchend).toBe(first);
    listeners.touchend?.({ target: {} });
    expect(f.focus).toBe(1);
  });
  it('Keyboard 버튼이 있으면 click만 부른다', () => {
    const { doc, f } = fakeDocument(['Reset', 'Keyboard'], true);
    expect(run(KEYBOARD_FOCUS_JS, doc)).toBe(true);
    expect(f.click).toBe(1);
    expect(f.focus).toBe(0);
  });
  it('버튼이 없으면 첫 입력칸에 focus를 부른다', () => {
    const { doc, f } = fakeDocument(['Reset'], true);
    expect(run(KEYBOARD_FOCUS_JS, doc)).toBe(true);
    expect(f.click).toBe(0);
    expect(f.focus).toBe(1);
    expect(f.focusOpts).toEqual({ preventScroll: true });
  });
  it('버튼도 입력칸도 없으면 아무것도 하지 않고 true', () => {
    const { doc, f } = fakeDocument([], false);
    expect(run(KEYBOARD_FOCUS_JS, doc)).toBe(true);
    expect(f.click + f.focus).toBe(0);
  });
});
