import { useCallback, useEffect, useState } from 'react';
import { SupabaseProvider } from '../../data';
import type { ChatSnapshot } from '../../data/supabase/chatTypes';
import type { DataProvider } from '../../data/types';
import { mergeRow, timeOf, typingChange } from './liveModel';

const KEY = {
  messages: 'messages',
  tasks: 'tasks',
  approvals: 'approvals',
  task_steps: 'steps',
} as const;
const RETRY_MS = 3000;

/** Supabase 모드에서만 실제 행을 돌려준다. 목 모드는 null. 끊기면 다시 붙고 놓친 행을 다시 읽는다. */
export function useLiveChat(data: DataProvider): ChatSnapshot | null {
  const live = data instanceof SupabaseProvider ? data : null;
  const [snap, setSnap] = useState<ChatSnapshot | null>(null);
  const [epoch, setEpoch] = useState(0);
  const reload = useCallback(() => live?.loadChat().then(setSnap, () => undefined), [live]);

  useEffect(() => {
    if (!live) return;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const off = live.watchChat(
      (c) =>
        setSnap((s) =>
          !s
            ? s
            : c.table === 'conversation_state'
              ? { ...s, typingUntil: typingChange(c) }
              : {
                  ...s,
                  [KEY[c.table]]: mergeRow(
                    s[KEY[c.table]] as { id: string | number }[],
                    c.record as { id: string | number },
                  ),
                },
        ),
      // 열릴 때마다 다시 읽어 끊긴 동안 놓친 행을 메운다.
      () => void reload(),
      () => {
        retry = setTimeout(() => setEpoch((n) => n + 1), RETRY_MS);
      },
    );
    return () => {
      clearTimeout(retry);
      off();
    };
  }, [live, epoch, reload]);

  return snap;
}

/** typing_until이 지나는 순간 다시 그리게 한다(폴링 없이 만료 시각에 맞춘 타이머 하나). */
export function useExpiryTick(until: string | null | undefined): void {
  const [, tick] = useState(0);
  useEffect(() => {
    const ms = timeOf(until) - Date.now();
    if (!until || !Number.isFinite(ms) || ms <= 0) return;
    const t = setTimeout(() => tick((n) => n + 1), ms + 20);
    return () => clearTimeout(t);
  }, [until]);
}
