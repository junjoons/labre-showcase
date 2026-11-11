import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';

/** 상태 표시줄 영역을 화면 배경색으로 덮는다. 탭 화면의 스크롤 뷰는 화면 가장자리까지 닿아(탭 바가 줄어들게 하려고) 글이 상태 표시줄 밑으로 지나가기 때문이다. */
export function TopScrim({ tone = 'bg' }: { tone?: 'bg' | 'grouped' }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: insets.top,
        backgroundColor: tone === 'grouped' ? colors.grouped : colors.bg,
      }}
    />
  );
}
