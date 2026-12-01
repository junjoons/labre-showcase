import { useEffect, useState } from 'react';
import { useData } from './useData';

/** 체험 모드 계정인지. 읽는 동안과 읽기 실패는 false(평소 화면). */
export function useDemo(): boolean {
  return useDemoState() === true;
}

/** 체험 여부. 읽기 전과 읽기 실패는 null(확정 전). 확정된 뒤에만 켜야 하는 것(입력 중 점)에 쓴다. */
export function useDemoState(): boolean | null {
  const data = useData();
  const [demo, setDemo] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    data.getProfile().then(
      (p) => alive && setDemo(p.demo === true),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data]);
  return demo;
}
