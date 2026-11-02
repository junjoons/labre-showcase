// 라이브 뷰 순수 로직. 목 단계라 URL은 로컬 HTML이고 값은 항상 가려진다.
export type LiveMode = 'watch' | 'mine';

export const nextMode = (m: LiveMode): LiveMode => (m === 'watch' ? 'mine' : 'watch');
export const webviewTouchable = (m: LiveMode): boolean => m === 'mine';
export const agentRunning = (m: LiveMode): boolean => m === 'watch';

export const MOCK_LIVE_TITLE = 'HY-ON 로그인 (목)';
export const MOCK_LIVE_FIELDS = [
  { label: '아이디', value: '••••••••' },
  { label: '비밀번호', value: '••••••••' },
];
