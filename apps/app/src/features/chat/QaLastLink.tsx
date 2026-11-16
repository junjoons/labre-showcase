import { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { getLastOpened, subscribeLastOpened } from './openLink';

/** QA 빌드 전용(ChatScreen이 정적 분기로 require): 마지막으로 연 링크 주소를 접근성 값으로 남긴다. */
export function QaLastLink() {
  const href = useSyncExternalStore(subscribeLastOpened, getLastOpened);
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel="마지막으로 연 링크"
      accessibilityValue={{ text: href ?? '없음' }}
      style={{ position: 'absolute', left: 0, bottom: 0, width: 2, height: 2 }}
    />
  );
}
