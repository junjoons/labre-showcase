// D-549 '라브레가 한 일' 접힘 줄의 동작('중지'·'보기') 표시 판정(순수, 화면 없음).
// 판단은 기존 taskCardView·taskActionsVisible·taskStatusLine을 그대로 불러 같은 결과를 내고,
// 위치(머리 줄 오른쪽 끝 '중지'·browser_open 줄 오른쪽 끝 '보기')만 정한다.
import { taskCardView } from '../cards/taskCardModel';
import { taskActionsVisible, taskStatusLine } from '../liveModel';
import type { StepLine, StepsView } from './stepsModel';

/** 라이브 뷰 '보기' 버튼을 붙이는 줄의 닫힌 이름표 키. */
export const OPEN_LIVE_LABEL_KEY = 'browser_open';

export interface StepsActionsInput {
  view: Pick<StepsView, 'lines'>;
  /** 묶음의 돌고 있는 작업 id(taskRunning). 없으면 null(학생 차례·끝난 작업 등) */
  task: string | null;
  docked: { taskId: string | null } | null;
  stalled: boolean;
  live: boolean;
  hasOpenLive: boolean;
  hasStop: boolean;
}

export interface StepsActionsResult {
  showStop: boolean;
  showOpenLive: boolean;
  openLiveLineKey: string | null;
}

function lastBrowserOpenKey(lines: readonly StepLine[]): string | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i]!.labelKey === OPEN_LIVE_LABEL_KEY) return lines[i]!.key;
  }
  return null;
}

export function stepsActions(p: StepsActionsInput): StepsActionsResult {
  if (!p.task) {
    return { showStop: false, showOpenLive: false, openLiveLineKey: null };
  }
  const card = taskCardView({
    line: taskStatusLine(p.stalled, p.live),
    actions: taskActionsVisible(p.task, p.docked, p.stalled),
    hasOpenLive: p.hasOpenLive,
    handoffLive: p.live,
    hasStop: p.hasStop,
  });
  return {
    showStop: card.showStop,
    showOpenLive: card.showOpenLive,
    openLiveLineKey: card.showOpenLive ? lastBrowserOpenKey(p.view.lines) : null,
  };
}
