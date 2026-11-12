// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(SettingsScreen이 정적 분기로 require).
// launch arg `-qaSettingsScroll 1`: 탭 없이 설정을 맨 아래까지 내린 상태를 연다.
import { Settings } from 'react-native';

export function readQaSettingsScroll(): boolean {
  return String(Settings.get('qaSettingsScroll')) === '1';
}
