/** 일정 탭이 눈에 들어올 때 다시 읽는 최소 간격(D-527). */
export const FOCUS_RELOAD_MIN_GAP_MS = 5_000;

/**
 * 탭에 다시 들어왔을 때 데이터를 다시 읽을지 정한다.
 * - 아직 한 번도 못 읽었으면(lastLoadedAt 없음) 읽는다(진행 중이면 reload가 합친다).
 * - 그 밖에는 마지막으로 읽은 지 minGapMs 이상일 때만 읽는다. 첫 포커스도 같다(탭은 앱 시작 때 이미 마운트돼 낡은 데이터가 남을 수 있다, D-566).
 * - firstFocus: true를 주면 읽지 않는다(옛 동작, 호출자가 건너뛰고 싶을 때만).
 */
export function shouldReloadOnFocus(args: {
  lastLoadedAt: number | null;
  now: number;
  firstFocus?: boolean;
  minGapMs?: number;
}): boolean {
  if (args.firstFocus) return false;
  if (args.lastLoadedAt === null) return true;
  return args.now - args.lastLoadedAt >= (args.minGapMs ?? FOCUS_RELOAD_MIN_GAP_MS);
}

/**
 * 당겨서 새로고침 한 번. 이미 진행 중이면 아무것도 하지 않고, 끝나면(실패해도) 표시를 끈다.
 * busy는 호출자가 가진 진행 표시(ref)다.
 */
export async function runPullRefresh(args: {
  reload: () => Promise<void>;
  isBusy: () => boolean;
  setBusy: (busy: boolean) => void;
}): Promise<void> {
  if (args.isBusy()) return;
  args.setBusy(true);
  try {
    await args.reload();
  } catch {
    // 읽기 실패는 이전 목록을 그대로 두고 조용히 넘어간다.
  } finally {
    args.setBusy(false);
  }
}
