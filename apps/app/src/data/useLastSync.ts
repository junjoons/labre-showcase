import { useEffect, useState } from 'react';
import { syncLabel, syncTime } from './syncLabel';
import { useData } from './useData';

/** undefined는 읽는 중, null은 동기화 기록 없음. */
function useLastSyncIso(): string | null | undefined {
  const data = useData();
  const [iso, setIso] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    data.getLastSync().then(
      (v) => alive && setIso(v),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data]);
  return iso;
}

/** "오늘 06:00 확인" 같은 마지막 동기화 문구. 기록이 없거나 읽는 중이면 null이라 줄을 숨긴다. */
export function useSyncLabel(): string | null {
  const iso = useLastSyncIso();
  return syncLabel(iso ?? null, useData().now());
}

/** "오늘 06:00" 같은 마지막 동기화 시각. 읽는 중이면 undefined, 기록이 없으면 null. */
export function useSyncTime(): string | null | undefined {
  const iso = useLastSyncIso();
  const now = useData().now();
  return iso === undefined ? undefined : syncTime(iso, now);
}
