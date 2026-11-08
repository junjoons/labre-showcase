// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(MemoryScreen이 정적 분기로 require).
// launch arg `-qaMemoryScene undo|erase|detail`: 탭 없이 지운 뒤 되돌리기 바, 전부 지우기 시트, 상세 시트 상태를 연다.
import { Settings } from 'react-native';

export function readQaMemoryScene(): 'undo' | 'erase' | 'detail' | null {
  const v = Settings.get('qaMemoryScene');
  return v === 'undo' || v === 'erase' || v === 'detail' ? v : null;
}
