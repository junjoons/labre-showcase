import { useCallback, useEffect, useState } from 'react';
import { SupabaseProvider } from '../../data';
import type { ChatSnapshot } from '../../data/supabase/chatTypes';
import type { DataProvider } from '../../data/types';
import { mergeRow } from './liveModel';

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
          s
            ? {
                ...s,
                [KEY[c.table]]: mergeRow(
                  s[KEY[c.table]] as { id: string | number }[],
                  c.record as { id: string | number },
                ),
              }
            : s,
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
