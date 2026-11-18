// 계정 삭제를 접수한 직후 첫 화면(로그인 또는 온보딩 시작)에 한 줄을 보이는 값. 메모리에만 둔다(앱을 끄면 사라진다).
import { useSyncExternalStore } from 'react';

let text: string | null = null;
const listeners = new Set<() => void>();

export const deletionNotice = {
  get: () => text,
  set(next: string): void {
    text = next;
    for (const l of [...listeners]) l();
  },
  clear(): void {
    if (text === null) return;
    text = null;
    for (const l of [...listeners]) l();
  },
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useDeletionNotice(): string | null {
  return useSyncExternalStore(deletionNotice.subscribe, deletionNotice.get);
}
