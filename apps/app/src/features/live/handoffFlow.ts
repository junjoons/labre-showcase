import type { LiveAccessMode } from './liveAccess';

export const HANDOFF_TIMEOUT_NOTICE =
  '직접 하셔야 하는 단계에서 기다리다 멈췄어요. 준비되시면 이어서 할 수 있어요.';

/** 라이브 뷰가 부르는 서버 쪽 셋(DataProvider의 일부) */
export interface HandoffApi {
  handoffTakeOver(taskId: string): Promise<boolean>;
  handoffTouch(taskId: string): Promise<boolean>;
  handoffFinish(taskId: string): Promise<boolean>;
}

/** touch 간격(앱이 활성일 때). 서버 시한은 10분(D-278)이라 2분이면 넉넉하다. */
export const TOUCH_EVERY_MS = 120_000;

/** '내가 할게': 서버가 넘겨받기를 받았을 때만 조작 주소를 다시 받는다. notice가 있으면 그 문구를 보인다. */
export async function takeOverFlow(
  api: HandoffApi,
  taskId: string,
  load: (mode: LiveAccessMode) => Promise<void>,
): Promise<{ notice: string | null }> {
  if (!(await api.handoffTakeOver(taskId))) return { notice: HANDOFF_TIMEOUT_NOTICE };
  await load('control');
  return { notice: null };
}

/** '다 했어요': true면 화면을 닫고(back) 서버가 이어 간다. false면 시간 초과 문구. */
export async function finishFlow(
  api: HandoffApi,
  taskId: string,
): Promise<{ back: boolean; notice: string | null }> {
  return (await api.handoffFinish(taskId))
    ? { back: true, notice: null }
    : { back: false, notice: HANDOFF_TIMEOUT_NOTICE };
}
