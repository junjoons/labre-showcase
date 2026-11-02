export type ApprovalScope = 'once' | 'task' | 'period' | 'always';

export const SCOPES: { value: ApprovalScope; label: string }[] = [
  { value: 'once', label: '1회' },
  { value: 'task', label: '이번 작업' },
  { value: 'period', label: '기간' },
  { value: 'always', label: '항상' },
];

/** 승인 응답을 대화에 남길 문구로. null은 취소. */
export function approvalReply(scope: ApprovalScope | null): string {
  if (!scope) return '취소했어요. 제출하지 않았어요.';
  const label = SCOPES.find((s) => s.value === scope)?.label;
  return `${label} 범위로 승인했어요. 이어서 진행할게요.`;
}

/** 넘겨받기 남은 시간을 "m:ss"로. 0 미만은 0:00, 소수는 내린다. */
export function formatRemaining(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type StepState = 'done' | 'active' | 'todo';

export interface TaskStep {
  label: string;
  state: StepState;
}
