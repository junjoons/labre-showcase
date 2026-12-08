import { useSyncExternalStore } from 'react';
import { useRecording } from './RecordingContext';

/**
 * 녹음 중 최근 소리 크기 고리(0~1)를 구독한다.
 * 파형 전용 구독을 써서 0.125초마다 바뀌어도 이 훅을 쓰는 컴포넌트만 다시 그려진다.
 */
export function useLiveLevels(): readonly number[] {
  const { levels } = useRecording();
  return useSyncExternalStore(levels.subscribe, levels.get);
}
