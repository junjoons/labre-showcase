// D-547 학생이 머리 줄을 눌러 정한 열림 상태를 work_ref별로 화면 단위로 보관한다.
// 행이 목록 가상화로 사라졌다 다시 그려져도 유지되고, 학생이 고른 값은 자동 규칙(foldPlan)을 이긴다.
import { useState } from 'react';

export interface StepsOpenStore {
  /** 안 눌렀으면 null. */
  get: (workRef: string) => boolean | null;
  set: (workRef: string, open: boolean) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStepsOpenStore(): StepsOpenStore {
  const values = new Map<string, boolean>();
  const listeners = new Set<() => void>();
  return {
    get: (workRef) => values.get(workRef) ?? null,
    set: (workRef, open) => {
      if (values.get(workRef) === open) return;
      values.set(workRef, open);
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** 화면(ChatScreen)에서 한 번 만들어 RowActions로 내린다. */
export function useStepsOpen(): StepsOpenStore {
  return useState(createStepsOpenStore)[0];
}
