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

/**
 * 라이브 뷰에 무엇을 그릴지(D-262). 화면(세션)이 없으면 빈 상자와 '내가 할게'를 그리지 않고,
 * 진행 중이 아니면 '중지'도 숨긴다. 버튼이 하나도 없으면 아래 시트도 없다.
 */
export function liveControls(s: { screen: boolean; running: boolean }): {
  box: boolean;
  takeOver: boolean;
  stop: boolean;
  sheet: boolean;
} {
  const stop = s.screen || s.running;
  return { box: s.screen, takeOver: s.screen, stop, sheet: s.screen || stop };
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
