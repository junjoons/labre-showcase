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
