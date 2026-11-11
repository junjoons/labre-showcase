/**
 * 앱이 approvals.scope에 쓰는 값. 허용 범위 고르기는 없앴고(v3, 11/10) 모든 승인은 1회다.
 * 'always'를 보내면 안 된다: 워커 resume은 scope가 null·'once'가 아니면 keep()→widen(until null)으로
 * 그 사이트 호스트 x 행동 종류의 영구 허가(permissions)를 쓰고, 그 뒤 같은 행동은 카드 없이 자동이 된다.
 * 카드가 학생에게 '항상 허용'을 말하지 않는 한 1회만 보낸다(D-91 보안 리뷰, CLAUDE.md 규칙 4).
 * AI가 쓴 과제의 제출도 1회다(Q-23, 워커 resume은 그 행의 once 외 값을 거절한다).
 */
export type ApprovalScope = 'once';

export function approvalScope(): ApprovalScope {
  return 'once';
}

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

/** 승인 응답을 대화에 남길 문구. 다음부터 묻지 않는다는 약속은 하지 않는다(사실이 아님). */
export function approvalReply(approved: boolean): string {
  return approved ? '승인했어요. 이어서 진행할게요.' : '취소했어요. 제출하지 않았어요.';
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
  /** task_steps.created_at을 서울 시각 HH:MM으로. 없으면 시각 칸을 비운다 */
  time?: string;
}

const SEOUL_MS = 9 * 3600_000;

/** task_steps 시각을 서울(UTC+9, 서머타임 없음) HH:MM으로. 없거나 읽지 못하면 undefined. */
export function stepTime(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const ms = Date.parse(iso.replace(/\.\d+/, ''));
  if (Number.isNaN(ms)) return undefined;
  const d = new Date(ms + SEOUL_MS);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export type TimelineDot = 'done' | 'current' | 'next';

export interface TimelineRow {
  key: string;
  time: string;
  label: string;
  dot: TimelineDot;
  bold: boolean;
  dim: boolean;
}

const DOT: Record<StepState, TimelineDot> = { done: 'done', active: 'current', todo: 'next' };

/** 단계 기록 한 줄씩(시각 46 · 점 18 · 내용). 대화 작업 카드와 라이브 뷰 시트가 같이 쓴다. */
export function timelineRows(steps: TaskStep[]): TimelineRow[] {
  return steps.map((s, i) => ({
    key: `${i}-${s.label}`,
    time: s.time ?? '',
    label: s.label,
    dot: DOT[s.state],
    bold: s.state === 'active',
    dim: s.state === 'todo',
  }));
}

/** 현재 단계 점등. 150ms, 동작 줄이기면 크기 변화 없이 크로스페이드만. */
export function stepMotion(reduce: boolean): { kind: 'pop' | 'fade'; ms: 150 } {
  return { kind: reduce ? 'fade' : 'pop', ms: 150 };
}
