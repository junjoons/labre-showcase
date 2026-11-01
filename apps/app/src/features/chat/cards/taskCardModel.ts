export type ApprovalScope = 'once' | 'task' | 'period' | 'always';

export const SCOPES: { value: ApprovalScope; label: string }[] = [
  { value: 'once', label: '1회' },
  { value: 'task', label: '이번 작업' },
  { value: 'period', label: '기간' },
  { value: 'always', label: '항상' },
];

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
