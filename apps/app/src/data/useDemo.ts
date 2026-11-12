import { useEffect, useState } from 'react';
import { useData } from './useData';

/** 체험 모드 계정인지. 읽는 동안과 읽기 실패는 false(평소 화면). */
export function useDemo(): boolean {
  const data = useData();
  const [demo, setDemo] = useState(false);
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
