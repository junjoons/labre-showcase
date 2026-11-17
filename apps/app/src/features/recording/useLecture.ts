import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useData } from '../../data';
import type { LectureDecision, LectureItem, LectureNotes } from '../../data/lecture';

/** 승인한 항목을 워커가 등록할 때까지 다시 읽는 간격. 화면이 떠 있고 앱이 앞에 있을 때만 읽는다. */
export const LECTURE_POLL_MS = 5_000;

/** 등록이 끝나길 기다리는 항목이 있으면 true. */
export const waitingForWorker = (items: LectureItem[]): boolean =>
  items.some((i) => i.status === 'approved');

/**
 * 한 녹음의 정리(노트·말로 한 공지 후보)를 읽는다. ready가 아니면 읽지 않는다.
 * 결정하면 바로 다시 읽고, 승인했는데 아직 등록 전인 항목이 있으면 5초마다 다시 읽는다(등록 결과는 항목 칸을 읽어 보인다).
 */
export function useLecture(recordingId: string | null, ready: boolean) {
  const data = useData();
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [items, setItems] = useState<LectureItem[] | null>(null);
  const [notes, setNotes] = useState<LectureNotes | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const notesLoaded = useRef(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setActive(st === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!recordingId || !ready || !focused || !active) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const read = async () => {
      try {
        const [i, n] = await Promise.all([
          data.getLectureItems(recordingId),
          notesLoaded.current ? Promise.resolve(undefined) : data.getLectureNotes(recordingId),
        ]);
        if (!alive) return;
        setItems(i);
        if (n !== undefined) {
          setNotes(n);
          notesLoaded.current = n !== null;
        }
        setFailed(false);
        if (waitingForWorker(i)) timer = setTimeout(() => void read(), LECTURE_POLL_MS);
      } catch {
        if (!alive) return;
        // 못 읽으면 지난 값을 두고 알린다. 승인 대기 중이었으면 다시 읽어 본다
        setFailed(true);
        timer = setTimeout(() => void read(), LECTURE_POLL_MS * 2);
      }
    };
    void read();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [data, recordingId, ready, focused, active, tick]);

  const decide = useCallback(
    async (id: string, decision: LectureDecision, date?: string) => {
      await data.decideLectureItem(id, decision, date);
      setTick((t) => t + 1);
    },
    [data],
  );

  return { items, notes, failed, decide };
}
