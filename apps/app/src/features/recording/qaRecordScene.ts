// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(RecordingContext가 정적 분기로 require).
// launch arg `-qaRecordScene idle|recording`: 녹음 탭의 대기·녹음 중 상태를 탭 없이 연다(idle은 기본값과 같다).
import { Settings } from 'react-native';
import type { Session } from './recordingModel';

export function readQaRecordScene(): Session {
  // 41:12 경과, 직접 표시 한 번(시안 Recording 장면)
  return Settings.get('qaRecordScene') === 'recording'
    ? { elapsedSec: 41 * 60 + 12, paused: false, marksSec: [38 * 60 + 5] }
    : null;
}
