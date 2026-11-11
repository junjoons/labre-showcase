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

/** 목 라이브 뷰 시트의 진행 기록. 목 데이터라 task_steps 시각이 없어 시각 칸은 비운다 */
export const MOCK_LIVE_STEPS: { label: string; state: 'done' | 'active' | 'todo' }[] = [
  { label: '학과 공지 확인', state: 'done' },
  { label: 'HY-ON 로그인', state: 'active' },
  { label: '신청서 작성', state: 'todo' },
];
