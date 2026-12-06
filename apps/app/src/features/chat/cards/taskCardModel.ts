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

/**
 * 넘겨받기 카드 문구(D-262). 학생이 손댈 화면이 살아 있을 때만 '직접 필요'다.
 * 시간이 지나 대기 상태가 됐으면(stalled) 딱지 없이 멈춤 안내만 하고 라이브 뷰 버튼을 두지 않는다.
 * 서버 사유 문구('학생이 직접 해야 하는 단계입니다.')는 그때 쓰지 않는다. 서버 문구 자체는 다음 카드 몫이다.
 * canFinish(작업이 기다리는 중)면 '다 했어요' 버튼도 둔다. outcome은 그 버튼의 서버 결과(D-279).
 */
export function handoffCopy(
  reason: string,
  stalled: boolean,
  canFinish = false,
  outcome: 'ok' | 'fail' | null = null,
): { tag: string | null; title: string; body: string; openLive: boolean; finish: boolean } {
  if (outcome === 'ok') {
    return { tag: null, title: reason, body: '이어서 진행할게요.', openLive: false, finish: false };
  }
  return stalled || outcome === 'fail'
    ? {
        tag: null,
        title: '작업이 중간에 멈췄어요.',
        body: '시간이 오래 걸려서 멈췄어요. 같은 일을 이어서 다시 해 볼게요.',
        openLive: false,
        finish: false,
      }
    : {
        tag: '직접 필요',
        title: reason,
        body: '끝내면 Labre가 이어서 진행해요.',
        openLive: true,
        finish: canFinish,
      };
}

/**
 * 작업 진행 카드 표시(D-295). 멈춘 작업은 line이 null(taskStatusLine(true))이라
 * 상태 줄과 '중지' 버튼을 함께 숨긴다: 멈춤 안내는 아래 HandoffCard 한 곳에서만 말하고,
 * 진행 중이 아닌 작업에는 '중지'를 보이지 않는다(D-262 taskRunning과 같은 규칙).
 */
export function taskCardView(p: {
  line?: string | null;
  actions?: boolean;
  hasOpenLive?: boolean;
  /** 같은 작업에 살아 있는 넘겨받기 카드가 있다: 라이브 뷰 버튼은 그 카드 하나만 둔다 */
  handoffLive?: boolean;
  hasStop?: boolean;
}): { line: string | null; showOpenLive: boolean; showStop: boolean } {
  const line = p.line && p.line.length > 0 ? p.line : null;
  const active = line !== null && (p.actions ?? true);
  return {
    line,
    showOpenLive: active && Boolean(p.hasOpenLive) && !p.handoffLive,
    showStop: active && Boolean(p.hasStop),
  };
}

export const SLOW_AFTER_MS = 60_000;

const STAGE_LINE: Record<string, string> = {
  reading_fresh: '학교 사이트에서 새로 읽고 있어요',
  login: '학교에 로그인하는 중이에요',
  browser: '학교 사이트에서 찾는 중이에요',
  waiting_student: '직접 해 주실 단계예요',
};

/**
 * 요청 단계 표시(D-380). stage가 없거나 done이면 null: 기존 카드·결과 카드 그대로.
 * 60초를 넘기면 같은 카드 안에 slow 한 줄을 더한다(말풍선·알림 아님). blocked는 서버 fact_line을 그대로 쓴다.
 */
export function taskProgress(p: {
  stage?: string | null;
  block?: { fact_line?: string; student_needed?: boolean } | null;
  startedAtMs?: number;
  nowMs: number;
}): { line: string; slow: string | null } | null {
  if (p.stage === 'blocked') {
    const fact = p.block?.fact_line;
    return fact ? { line: fact, slow: null } : null;
  }
  const line = p.stage ? STAGE_LINE[p.stage] : undefined;
  if (!line) return null;
  const slow =
    p.stage !== 'waiting_student' &&
    p.startedAtMs !== undefined &&
    p.nowMs - p.startedAtMs > SLOW_AFTER_MS
      ? '조금 오래 걸리고 있어요'
      : null;
  return { line, slow };
}

export type StepState = 'done' | 'active' | 'hold' | 'todo';

const STEP_LABELS = ['로그인', '확인', '정리'] as const;
/** stage별 지금 칸(0부터)과 그 칸의 상태. 앞 칸은 완료, 뒤 칸은 남음 */
const STEP_AT: Record<string, [number, 'active' | 'hold']> = {
  login: [0, 'active'],
  reading_fresh: [1, 'active'],
  browser: [1, 'active'],
  waiting_student: [1, 'hold'],
};

/** 3칸 진행 막대(D-493). stage가 없거나 blocked·done·알 수 없는 값이면 null: 막대를 그리지 않는다. */
export function taskSteps(stage?: string | null): { label: string; state: StepState }[] | null {
  const at = stage ? STEP_AT[stage] : undefined;
  if (!at) return null;
  return STEP_LABELS.map((label, i) => ({
    label,
    state: i < at[0] ? 'done' : i === at[0] ? at[1] : 'todo',
  }));
}

/** 경과 시간 글. 60초까지는 'N초째', 넘으면 'N분째'(내림). */
export function elapsedText(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return s <= 60 ? `${s}초째` : `${Math.floor(s / 60)}분째`;
}
