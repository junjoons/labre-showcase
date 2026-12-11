import { describe, expect, it } from 'vitest';
import * as model from './liveModel';
import {
  KEYBOARD_FOCUS_JS,
  LIVE_DEFAULT_TITLE,
  LOAD_TIMEOUT_MS,
  MOCK_LIVE_FIELDS,
  MOCK_WATCH_GUIDE,
  MOCK_MINE_GUIDE,
  TAP_FOCUS_JS,
  agentRunning,
  coverNext,
  coverOf,
  liveControls,
  liveCoverKey,
  liveHandoffSummary,
  liveNavAllowed,
  loadTimedOut,
  nextMode,
  webviewTouchable,
  type LiveInput,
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

const RUN = 'Labre가 하는 중이에요. 보기만 할 수 있어요.';
const WAIT = "Labre는 멈춰서 기다리고 있어요. 직접 하려면 아래 '내가 할게'를 누르세요.";
const SOON = '화면이 뜨면 직접 할 수 있어요.';
const MINE_GUIDE = '화면을 직접 눌러 마쳐 주세요. 글자는 칸을 누른 뒤 키보드 버튼으로 쳐요.';
const inp = (o: Partial<LiveInput>): LiveInput => ({ phase: 'ready', running: true, ...o });

describe('liveControls(D-262·D-643): 상태 여섯', () => {
  it('a 주소 받는 중: 캡슐 없음, 칸 안 연결하는 중, 시트 [중지][내가 할게 비활성]', () => {
    const c = liveControls(inp({ phase: 'loading' }));
    expect(c.panel).toBe('connecting');
    expect(c.capsule).toBeNull();
    expect(c.guide).toBe(SOON);
    expect(c.panelText).toBe('연결하는 중이에요');
    expect(c.stop).toBe(true);
    expect(c.action).toEqual({ kind: 'takeOver', label: '내가 할게', disabled: true });
    expect(c.keyboard).toBe(false);
    expect(c.outline).toBe(false);
    expect(c.sheet).toBe(true);
  });
  it('b 화면 그리는 중(보기): 캡슐 보기 전용, 진행 막대 덮개, [중지][내가 할게]', () => {
    const c = liveControls(inp({ mode: 'view', web: 'loading' }));
    expect(c.panel).toBe('rendering');
    expect(c.panelText).toBe('화면을 불러오는 중이에요');
    expect(c.capsule).toEqual({ tone: 'watch', label: '보기 전용' });
    expect(c.guide).toBe(SOON);
    expect(c.stop).toBe(true);
    expect(c.action).toEqual({ kind: 'takeOver', label: '내가 할게', disabled: false });
    expect(c.keyboard).toBe(false);
  });
  it('c 보기 전용: 작업이 돌고 있으면 Labre가 하는 중이에요', () => {
    const c = liveControls(inp({ mode: 'view', web: 'loaded', running: true }));
    expect(c.panel).toBe('remote');
    expect(c.capsule).toEqual({ tone: 'watch', label: '보기 전용' });
    expect(c.guide).toBe(RUN);
    expect(c.stop).toBe(true);
    expect(c.action).toEqual({ kind: 'takeOver', label: '내가 할게', disabled: false });
    expect(c.keyboard).toBe(false);
    expect(c.outline).toBe(false);
  });
  it('c 보기 전용: 작업이 멈춰 있으면 내가 할게를 안내하고 중지는 그대로', () => {
    const c = liveControls(inp({ mode: 'view', web: 'loaded', running: false }));
    expect(c.guide).toBe(WAIT);
    expect(c.stop).toBe(true);
    expect(c.action.kind).toBe('takeOver');
  });
  it('d 내가 조작 중: 보라 캡슐, 테두리 2, 키보드 버튼, [중지][다 했어요]', () => {
    const c = liveControls(inp({ mode: 'control', web: 'loaded', running: false }));
    expect(c.panel).toBe('remote');
    expect(c.capsule).toEqual({ tone: 'mine', label: '내가 조작 중' });
    expect(c.outline).toBe(true);
    expect(c.guide).toBe(MINE_GUIDE);
    expect(c.keyboard).toBe(true);
    expect(c.stop).toBe(true);
    expect(c.action).toEqual({ kind: 'done', label: '다 했어요', disabled: false });
  });
  it('d 조작 모드에서 화면을 그리는 동안은 덮개와 조작 캡슐, 키보드 버튼은 아직 없다', () => {
    const c = liveControls(inp({ mode: 'control', web: 'loading' }));
    expect(c.panel).toBe('rendering');
    expect(c.capsule?.tone).toBe('mine');
    expect(c.outline).toBe(true);
    expect(c.keyboard).toBe(false);
    expect(c.action.kind).toBe('done');
  });
  it('e 주소 받기 실패(phase error): 캡슐 없음, 못 불러옴, [중지][다시 시도]', () => {
    const c = liveControls(inp({ phase: 'error' }));
    expect(c.panel).toBe('failed');
    expect(c.capsule).toBeNull();
    expect(c.title).toBe(LIVE_DEFAULT_TITLE);
    expect(c.panelText).toBe('화면을 불러오지 못했어요');
    expect(c.panelSub).toBe('인터넷 연결을 확인하고 다시 시도해 주세요.');
    expect(c.stop).toBe(true);
    expect(c.action).toEqual({ kind: 'retry', label: '다시 시도', disabled: false });
    expect(c.keyboard).toBe(false);
    expect(c.outline).toBe(false);
  });
  it('e WebView 실패: 조작 모드여도 캡슐·테두리·키보드가 없고 다시 시도', () => {
    for (const mode of ['view', 'control'] as const) {
      const c = liveControls(inp({ mode, web: 'failed' }));
      expect(c.panel).toBe('failed');
      expect(c.capsule).toBeNull();
      expect(c.outline).toBe(false);
      expect(c.keyboard).toBe(false);
      expect(c.action).toEqual({ kind: 'retry', label: '다시 시도', disabled: false });
    }
  });
  it('e 시간 초과: 20초 안에 불러옴이 안 오면 못 불러옴이 된다', () => {
    const key = liveCoverKey('view', 1);
    let cover = coverOf(null, key);
    cover = coverNext(cover, key, { type: 'start' });
    expect(liveControls(inp({ mode: 'view', web: cover.status })).panel).toBe('rendering');
    cover = coverNext(cover, key, { type: 'fail' });
    const c = liveControls(inp({ mode: 'view', web: cover.status }));
    expect(c.panel).toBe('failed');
    expect(c.action.kind).toBe('retry');
    expect(c.capsule).toBeNull();
  });
  it('e′ 화면이 닫힘(phase none): 캡슐 없음, 닫힘 안내, [중지(돌 때만)][대화로 돌아가기]', () => {
    const on = liveControls(inp({ phase: 'none', running: true }));
    expect(on.panel).toBe('closed');
    expect(on.capsule).toBeNull();
    expect(on.panelText).toBe('지금은 볼 화면이 없어요');
    expect(on.panelSub).toBe('기다리는 시간이 지나 화면이 닫혔어요. 대화에서 다시 부탁해 주세요.');
    expect(on.stop).toBe(true);
    expect(on.action).toEqual({ kind: 'back', label: '대화로 돌아가기', disabled: false });
    expect(on.keyboard).toBe(false);
    expect(on.sheet).toBe(true);
    const off = liveControls(inp({ phase: 'none', running: false }));
    expect(off.stop).toBe(false);
    expect(off.action.kind).toBe('back');
    expect(off.sheet).toBe(true);
  });
  it('상태마다 위 굵은 줄·안내 한 줄·시트가 있다', () => {
    const all: LiveInput[] = [
      inp({ phase: 'loading' }),
      inp({ mode: 'view', web: 'loading' }),
      inp({ mode: 'view', web: 'loaded' }),
      inp({ mode: 'control', web: 'loaded' }),
      inp({ phase: 'error' }),
      inp({ mode: 'view', web: 'failed' }),
      inp({ phase: 'none' }),
    ];
    for (const i of all) {
      const c = liveControls(i);
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.guide.length).toBeGreaterThan(0);
      expect(c.sheet).toBe(true);
    }
  });
  it('notice가 있으면 안내 자리에 notice를 보인다', () => {
    const n = '직접 하셔야 하는 단계에서 기다리다 멈췄어요. 준비되시면 이어서 할 수 있어요.';
    expect(liveControls(inp({ mode: 'view', web: 'loaded', notice: n })).guide).toBe(n);
    expect(liveControls(inp({ phase: 'none', notice: n })).guide).toBe(n);
    expect(liveControls(inp({ phase: 'loading', notice: n })).guide).toBe(n);
  });
  it('굵은 줄은 승인 summary, 없거나 비면 직접 해 주실 차례예요', () => {
    expect(liveControls(inp({ phase: 'loading', summary: 'HY-ON 로그인' })).title).toBe(
      'HY-ON 로그인',
    );
    expect(liveControls(inp({ phase: 'loading', summary: null })).title).toBe(
      '직접 해 주실 차례예요',
    );
    expect(liveControls(inp({ phase: 'loading', summary: '  ' })).title).toBe(
      '직접 해 주실 차례예요',
    );
    expect(LIVE_DEFAULT_TITLE).toBe('직접 해 주실 차례예요');
  });
  it("화면 문구 어디에도 '에이전트'가 없다", () => {
    const all: LiveInput[] = [
      inp({ phase: 'loading' }),
      inp({ mode: 'view', web: 'loading' }),
      inp({ mode: 'view', web: 'loaded', running: true }),
      inp({ mode: 'view', web: 'loaded', running: false }),
      inp({ mode: 'control', web: 'loaded' }),
      inp({ phase: 'error' }),
      inp({ mode: 'control', web: 'failed' }),
      inp({ phase: 'none' }),
    ];
    for (const i of all) {
      const c = liveControls(i);
      const text = [
        c.title,
        c.guide,
        c.panelText,
        c.panelSub,
        c.capsule?.label ?? '',
        c.action.label,
      ].join('|');
      expect(text).not.toContain('에이전트');
    }
    expect(MOCK_WATCH_GUIDE).not.toContain('에이전트');
    expect(MOCK_MINE_GUIDE).not.toContain('에이전트');
    expect(MOCK_WATCH_GUIDE).toBe(RUN);
    expect(MOCK_MINE_GUIDE).toBe(MINE_GUIDE);
  });
  it('옛 상태 글이 없다', () => {
    const all: LiveInput[] = [
      inp({ phase: 'loading' }),
      inp({ mode: 'view', web: 'loaded' }),
      inp({ mode: 'control', web: 'loaded' }),
      inp({ phase: 'none' }),
    ];
    for (const i of all) {
      const c = liveControls(i);
      expect([c.guide, c.panelText].join('|')).not.toMatch(/불러오는 중이에요$|·/);
    }
  });
  it('빨강 색을 쓰지 않는다(캡슐 톤은 watch·mine 둘뿐)', () => {
    const tones = [
      liveControls(inp({ mode: 'view', web: 'loaded' })).capsule?.tone,
      liveControls(inp({ mode: 'control', web: 'loaded' })).capsule?.tone,
    ];
    expect(tones).toEqual(['watch', 'mine']);
  });
  it('목 라이브 뷰에 단계 목록 데이터가 없다', () => {
    expect('MOCK_LIVE_STEPS' in model).toBe(false);
  });
});

describe('불러오기 덮개와 시간 초과(D-643)', () => {
  it('20초 경계: 19.999초 전은 실패 아님, 20초에 실패, 먼저 불러옴이면 실패 아님', () => {
    expect(LOAD_TIMEOUT_MS).toBe(20_000);
    expect(loadTimedOut(1000, 1000 + 19_999, false)).toBe(false);
    expect(loadTimedOut(1000, 1000 + 20_000, false)).toBe(true);
    expect(loadTimedOut(1000, 1000 + 25_000, false)).toBe(true);
    expect(loadTimedOut(1000, 1000 + 25_000, true)).toBe(false);
    expect(loadTimedOut(1000, 1000 + 20_000, true)).toBe(false);
  });
  it('onLoadStart·onLoadProgress·onLoadEnd 순서로 덮개가 돈다', () => {
    const key = liveCoverKey('view', 1);
    let c = coverOf(null, key);
    expect(c).toEqual({ key, status: 'loading', progress: 0 });
    c = coverNext(c, key, { type: 'start' });
    c = coverNext(c, key, { type: 'progress', progress: 0.4 });
    expect(c).toEqual({ key, status: 'loading', progress: 0.4 });
    c = coverNext(c, key, { type: 'progress', progress: 7 });
    expect(c.progress).toBe(1);
    c = coverNext(c, key, { type: 'progress', progress: -1 });
    expect(c.progress).toBe(0);
    c = coverNext(c, key, { type: 'end' });
    expect(c.status).toBe('loaded');
  });
  it('불러온 뒤에는 start·progress·timeout이 덮개를 되살리지 않는다', () => {
    const key = liveCoverKey('view', 1);
    let c = coverNext(coverOf(null, key), key, { type: 'end' });
    c = coverNext(c, key, { type: 'start' });
    c = coverNext(c, key, { type: 'progress', progress: 0.2 });
    expect(c.status).toBe('loaded');
    c = coverNext(c, key, { type: 'fail', timeout: true });
    expect(c.status).toBe('loaded');
  });
  it('onError·onHttpError·웹 프로세스 종료는 불러온 뒤에도 못 불러옴이고 그대로 남는다', () => {
    const key = liveCoverKey('control', 2);
    let c = coverNext(coverOf(null, key), key, { type: 'end' });
    c = coverNext(c, key, { type: 'fail' });
    expect(c.status).toBe('failed');
    c = coverNext(c, key, { type: 'end' });
    expect(c.status).toBe('failed');
  });
  it('보기→조작(새 key)이면 덮개가 처음으로 돌아간다', () => {
    const k1 = liveCoverKey('view', 1);
    let c = coverNext(coverOf(null, k1), k1, { type: 'progress', progress: 0.9 });
    c = coverNext(c, k1, { type: 'end' });
    expect(c.status).toBe('loaded');
    const k2 = liveCoverKey('control', 2);
    expect(k2).not.toBe(k1);
    expect(coverOf(c, k2)).toEqual({ key: k2, status: 'loading', progress: 0 });
    // 새 key로 오는 첫 이벤트도 처음부터 시작한다
    expect(coverNext(c, k2, { type: 'start' })).toEqual({
      key: k2,
      status: 'loading',
      progress: 0,
    });
  });
  it('다시 시도(같은 모드, 새 번호)도 덮개를 처음부터 돌린다', () => {
    const k1 = liveCoverKey('view', 1);
    const failed = coverNext(coverOf(null, k1), k1, { type: 'fail' });
    expect(failed.status).toBe('failed');
    const k2 = liveCoverKey('view', 2);
    expect(coverOf(failed, k2).status).toBe('loading');
  });
});

describe('liveHandoffSummary(D-643)', () => {
  const a = (o: Record<string, unknown>) => ({
    task_id: 't-1',
    tier: 'human',
    status: 'pending',
    action: 'handoff',
    summary: '학교 로그인을 직접 해 주세요',
    ...o,
  });
  it('같은 작업의 열린 human 넘겨받기 승인 summary를 읽는다', () => {
    expect(liveHandoffSummary({ approvals: [a({})] } as never, 't-1')).toBe(
      '학교 로그인을 직접 해 주세요',
    );
  });
  it('다른 작업·결정된 승인·사람 승인이 아닌 것·주문 기록·없는 summary는 null', () => {
    const snap = (x: Record<string, unknown>) => ({ approvals: [a(x)] }) as never;
    expect(liveHandoffSummary(snap({ task_id: 't-2' }), 't-1')).toBeNull();
    expect(liveHandoffSummary(snap({ status: 'approved' }), 't-1')).toBeNull();
    expect(liveHandoffSummary(snap({ tier: 'low' }), 't-1')).toBeNull();
    expect(liveHandoffSummary(snap({ basis: 'order' }), 't-1')).toBeNull();
    expect(liveHandoffSummary(snap({ summary: null }), 't-1')).toBeNull();
    expect(liveHandoffSummary(snap({ action: 'otp' }), 't-1')).toBeNull();
    expect(liveHandoffSummary(null, 't-1')).toBeNull();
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
