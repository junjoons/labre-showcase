export type ApprovalScope = 'once' | 'task' | 'period' | 'always';

export const SCOPES: { value: ApprovalScope; label: string }[] = [
  { value: 'once', label: '1회' },
  { value: 'task', label: '이번 작업' },
  { value: 'period', label: '기간' },
  { value: 'always', label: '항상' },
];

/** AI가 쓴 과제의 제출 카드가 학생에게 받는 확인. 둘 다 있어야 승인 버튼이 열린다(DECISIONS Q-23) */
export const AI_USE_CHECKS = [
  { key: 'allowed', label: '이 과목이 AI 사용을 허용하는 것을 확인했어요' },
  { key: 'disclosed', label: 'AI 사용을 과제에 표기했어요' },
] as const;

export type AiUseChecks = Record<(typeof AI_USE_CHECKS)[number]['key'], boolean>;

/** 승인 버튼이 열리는가. AI가 쓴 과제의 제출이 아니면 항상 열린다. */
export function canApprove(aiUse: boolean, checks: AiUseChecks): boolean {
  return !aiUse || (checks.allowed && checks.disclosed);
}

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
