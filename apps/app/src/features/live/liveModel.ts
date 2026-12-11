// 라이브 뷰 순수 로직. 목 단계라 URL은 로컬 HTML이고 값은 항상 가려진다.
import { isKernelHost } from './liveAccess';

export type LiveMode = 'watch' | 'mine';

export const nextMode = (m: LiveMode): LiveMode => (m === 'watch' ? 'mine' : 'watch');
export const webviewTouchable = (m: LiveMode): boolean => m === 'mine';
export const agentRunning = (m: LiveMode): boolean => m === 'watch';

export const MOCK_LIVE_TITLE = 'HY-ON 로그인 (목)';
export const MOCK_LIVE_FIELDS = [
  { label: '아이디', value: '••••••••' },
  { label: '비밀번호', value: '••••••••' },
];

// ── 라이브 뷰 화면 상태(D-643, 시안 v2) ─────────────────────────────────────────
export const LIVE_DEFAULT_TITLE = '직접 해 주실 차례예요';
export const LIVE_SOON_GUIDE = '화면이 뜨면 직접 할 수 있어요.';
const WATCH_RUNNING_GUIDE = 'Labre가 하는 중이에요. 보기만 할 수 있어요.';
const WATCH_WAITING_GUIDE =
  "Labre는 멈춰서 기다리고 있어요. 직접 하려면 아래 '내가 할게'를 누르세요.";
const MINE_GUIDE = '화면을 직접 눌러 마쳐 주세요. 글자는 칸을 누른 뒤 키보드 버튼으로 쳐요.';
const FAILED_GUIDE = '연결이 되면 이어서 할 수 있어요.';
const CLOSED_GUIDE = '지금은 직접 할 일이 없어요.';
/** 목 라이브 뷰의 안내(목 화면 구조는 그대로, 문구만 새 안내로) */
export const MOCK_WATCH_GUIDE = WATCH_RUNNING_GUIDE;
export const MOCK_MINE_GUIDE = MINE_GUIDE;

/** 원격 화면을 불러오는 데 기다리는 한도. 첫 onLoadEnd가 이 안에 안 오면 못 불러옴 */
export const LOAD_TIMEOUT_MS = 20_000;

/** 첫 onLoadEnd가 아직 안 왔고 시작한 지 LOAD_TIMEOUT_MS가 지났으면 true */
export function loadTimedOut(startedAtMs: number, nowMs: number, loaded: boolean): boolean {
  return !loaded && nowMs - startedAtMs >= LOAD_TIMEOUT_MS;
}

/** WebView 불러오기 덮개 상태 */
export type LiveWeb = 'loading' | 'loaded' | 'failed';
export interface WebCover {
  key: string;
  status: LiveWeb;
  /** 0~1, 진행 막대 */
  progress: number;
}
export type WebEvent =
  | { type: 'start' }
  | { type: 'progress'; progress: number }
  | { type: 'end' }
  /** onError·onHttpError·onContentProcessDidTerminate. timeout이면 시간 초과(이미 불러온 뒤에는 무시) */
  | { type: 'fail'; timeout?: boolean };

/** WebView key(모드 + 불러온 번호). 바뀌면 덮개가 처음부터 다시 돈다 */
export const liveCoverKey = (mode: 'view' | 'control', gen: number): string => `${mode}-${gen}`;

/** key가 다르거나 없으면 처음 상태(불러오는 중, 0)로 */
export function coverOf(c: WebCover | null, key: string): WebCover {
  return c && c.key === key ? c : { key, status: 'loading', progress: 0 };
}

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

export function coverNext(c: WebCover | null, key: string, ev: WebEvent): WebCover {
  const cur = coverOf(c, key);
  if (cur.status === 'failed') return cur; // 다시 시도(새 key)로만 벗어난다
  switch (ev.type) {
    case 'start':
      return cur.status === 'loaded' ? cur : { ...cur, status: 'loading' };
    case 'progress':
      return cur.status === 'loaded' ? cur : { ...cur, progress: clamp01(ev.progress) };
    case 'end':
      return { ...cur, status: 'loaded', progress: 1 };
    case 'fail':
      return ev.timeout && cur.status === 'loaded' ? cur : { ...cur, status: 'failed' };
  }
}

export interface LiveInput {
  /** useHandoffLive phase */
  phase: 'loading' | 'none' | 'error' | 'ready';
  /** phase ready일 때 받은 주소의 모드 */
  mode?: 'view' | 'control';
  /** phase ready일 때 WebView 덮개 상태(없으면 불러오는 중) */
  web?: LiveWeb;
  /** 작업이 돌고 있다(chat/liveModel taskRunning) */
  running: boolean;
  /** 시간 초과 안내 등. 있으면 안내 한 줄 자리에 그대로 보인다 */
  notice?: string | null;
  /** 같은 작업의 열린 넘겨받기 승인 summary */
  summary?: string | null;
}

export type SheetActionKind = 'takeOver' | 'done' | 'retry' | 'back';
export interface LiveView {
  /** 위 굵은 줄 */
  title: string;
  /** 머리 오른쪽 모드 캡슐. 모드를 모르면 null */
  capsule: { tone: 'watch' | 'mine'; label: string } | null;
  /** 안내 한 줄(notice가 있으면 notice) */
  guide: string;
  /** 칸 안: 주소 받는 중 | 화면 그리는 중(덮개) | 원격 화면 | 못 불러옴 | 닫힘 */
  panel: 'connecting' | 'rendering' | 'remote' | 'failed' | 'closed';
  panelText: string;
  panelSub: string;
  /** 조작 모드: 칸 테두리 2 accent */
  outline: boolean;
  /** 칸 아래 키보드 버튼 */
  keyboard: boolean;
  stop: boolean;
  /** 시트 오른쪽 초록 자리: 다음에 할 일 하나 */
  action: { kind: SheetActionKind; label: string; disabled: boolean };
  /** 시트는 모든 상태에서 있다 */
  sheet: true;
}

const CAPSULES = {
  watch: { tone: 'watch', label: '보기 전용' },
  mine: { tone: 'mine', label: '내가 조작 중' },
} as const;

/**
 * 라이브 뷰에 무엇을 그릴지(D-262 → D-643 v2). 모든 상태에서 위 굵은 줄·안내·칸·시트가 있다.
 * 시트 오른쪽은 내가 할게 → 다 했어요 → (못 불러오면) 다시 시도 → (닫힘이면) 대화로 돌아가기.
 * 닫힘(phase none)에서만 '중지'가 작업이 돌 때로 줄어든다(지금 stop 규칙).
 */
export function liveControls(s: LiveInput): LiveView {
  const title = s.summary?.trim() ? s.summary.trim() : LIVE_DEFAULT_TITLE;
  const take = (disabled: boolean): LiveView['action'] => ({
    kind: 'takeOver',
    label: '내가 할게',
    disabled,
  });
  const base = { title, sheet: true as const, outline: false, keyboard: false, stop: true };
  const guide = (g: string): string => s.notice || g;

  if (s.phase === 'loading')
    return {
      ...base,
      capsule: null,
      guide: guide(LIVE_SOON_GUIDE),
      panel: 'connecting',
      panelText: '연결하는 중이에요',
      panelSub: '',
      action: take(true),
    };
  if (s.phase === 'none')
    return {
      ...base,
      stop: s.running,
      capsule: null,
      guide: guide(CLOSED_GUIDE),
      panel: 'closed',
      panelText: '지금은 볼 화면이 없어요',
      panelSub: '기다리는 시간이 지나 화면이 닫혔어요. 대화에서 다시 부탁해 주세요.',
      action: { kind: 'back', label: '대화로 돌아가기', disabled: false },
    };
  const failed = s.phase === 'error' || s.web === 'failed';
  if (failed)
    return {
      ...base,
      capsule: null,
      guide: guide(FAILED_GUIDE),
      panel: 'failed',
      panelText: '화면을 불러오지 못했어요',
      panelSub: '인터넷 연결을 확인하고 다시 시도해 주세요.',
      action: { kind: 'retry', label: '다시 시도', disabled: false },
    };
  const mine = s.mode === 'control';
  const loaded = s.web === 'loaded';
  return {
    ...base,
    capsule: mine ? CAPSULES.mine : CAPSULES.watch,
    guide: guide(
      mine
        ? MINE_GUIDE
        : !loaded
          ? LIVE_SOON_GUIDE
          : s.running
            ? WATCH_RUNNING_GUIDE
            : WATCH_WAITING_GUIDE,
    ),
    panel: loaded ? 'remote' : 'rendering',
    panelText: loaded ? '' : '화면을 불러오는 중이에요',
    panelSub: '',
    outline: mine,
    keyboard: mine && loaded,
    action: mine ? { kind: 'done', label: '다 했어요', disabled: false } : take(false),
  };
}

/** 같은 작업의 열린(pending) 사람 넘겨받기 승인 summary(대화 카드 제목과 같은 문장). 없으면 null */
export function liveHandoffSummary(
  snap: {
    approvals: readonly {
      task_id: string | null;
      tier: string;
      status: string;
      action: string;
      summary: string | null;
      basis?: string;
    }[];
  } | null,
  taskId: string,
): string | null {
  if (!snap) return null;
  for (const a of snap.approvals) {
    if (
      a.task_id === taskId &&
      a.tier === 'human' &&
      a.status === 'pending' &&
      a.basis !== 'order' &&
      a.action !== 'otp' &&
      a.action !== 'easy_auth' &&
      a.summary
    )
      return a.summary;
  }
  return null;
}

/** WebView 이동 허용. 맨 위 창은 Kernel 호스트만, 하위 프레임은 Kernel 호스트나 about:blank·about:srcdoc. */
export function liveNavAllowed(url: string, isTopFrame: boolean): boolean {
  if (isKernelHost(url)) return true;
  return !isTopFrame && (url === 'about:blank' || url === 'about:srcdoc');
}

// 조작 모드에서 iOS 키보드를 띄운다(D-331). 입력은 사용자가 WebView 안에서 직접 치고,
// 이 스크립트는 값을 읽거나 내보내지 않는다(리스너·postMessage·fetch 없음).
const FOCUS_BODY = `var b=Array.prototype.slice.call(document.querySelectorAll('button,[role="button"]')).filter(function(e){return /keyboard/i.test((e.getAttribute('name')||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.textContent||''));})[0];
if(b){b.click();}else{var i=document.querySelectorAll('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=file])')[0];if(i){i.focus({preventScroll:true});}}`;

export const KEYBOARD_FOCUS_JS = `(function(){${FOCUS_BODY}})();true;`;

/** 원격 화면을 누른 사용자 동작(touchend) 안에서 같은 포커스를 부른다. 한 번만 등록 */
export const TAP_FOCUS_JS = `(function(){if(window.__labreTapFocus){return;}window.__labreTapFocus=true;document.addEventListener('touchend',function(ev){var t=ev&&ev.target;if(t&&t.closest&&t.closest('button,[role="button"]')){return;}${FOCUS_BODY}},true);})();true;`;
