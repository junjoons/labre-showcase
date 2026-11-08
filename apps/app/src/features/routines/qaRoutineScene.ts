// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(RoutinesScreen이 정적 분기로 require).
// launch arg `-qaRoutineScene off|undo|detail`: 탭 없이 첫 켜진 행을 끈 상태, 지운 뒤 되돌리기 바, 지우기 시트 상태를 연다.
import { Settings } from 'react-native';

export function readQaRoutineScene(): 'off' | 'undo' | 'detail' | null {
  const v = Settings.get('qaRoutineScene');
  return v === 'off' || v === 'undo' || v === 'detail' ? v : null;
}
