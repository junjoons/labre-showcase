import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useData } from '../../data';
import type { RecordingRow } from '../../data/recordings';
import { isSettled } from './recordingStatus';

/** 서버 상태를 읽는 간격. 화면이 떠 있고 앱이 앞에 있을 때만 읽는다. */
export const ROWS_POLL_MS = 10_000;

/**
 * 녹음 행(recordings, RLS 자기 것만)을 화면이 떠 있을 때만 10초마다 읽는다. 읽을 때마다 onTick으로
 * 올리기를 이어 간다(없는 조각 다시 걸기·서버가 받은 뒤 parts/ 지우기). 모두 끝난 상태면 그만 읽는다.
 */
export function useRecordingRows(
  ids: string[],
  onTick: (id: string) => void,
): { rows: Map<string, RecordingRow>; refresh: () => void; loaded: boolean } {
  const data = useData();
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [rows, setRows] = useState(() => new Map<string, RecordingRow>());
  const [tick, setTick] = useState(0);
  /** 첫 읽기가 끝났는지(성공이든 실패든). 행이 없을 때 '찾지 못함'과 '아직 읽는 중'을 가른다 */
  const [loaded, setLoaded] = useState(false);
  const key = ids.join(',');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setActive(st === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!focused || !active || ids.length === 0) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const read = async () => {
      ids.forEach(onTick);
      let next: RecordingRow[] = [];
      try {
        next = await data.getRecordings({ ids });
      } catch {
        // 못 읽으면 지난 값을 둔다(다음 때 다시)
      }
      if (!alive) return;
      setLoaded(true);
      const map = new Map(next.map((r) => [r.id, r]));
      if (next.length) setRows(map);
      const done = ids.every((id) => isSettled(map.get(id) ?? null));
      if (!done) timer = setTimeout(() => void read(), ROWS_POLL_MS);
    };
    void read();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, focused, active, key, tick]);

  return { rows, refresh: () => setTick((t) => t + 1), loaded };
}
