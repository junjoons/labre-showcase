import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';

/** 화면 배경(bg|grouped)과 위·아래 안전 영역을 한 곳에서 처리한다. bottom={false}면 아래는 화면이 직접 처리한다(자기 배경 바, 키보드). */
export function Screen({
  tone = 'bg',
  bottom = true,
  children,
}: {
  tone?: 'bg' | 'grouped';
  bottom?: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: bottom ? insets.bottom : 0,
        backgroundColor: tone === 'grouped' ? colors.grouped : colors.bg,
      }}
    >
      {children}
    </View>
  );
}

/** 큰 제목 블록 여백(와이어프레임 Week·Detail). */
export const TITLE_BLOCK = { paddingTop: 6, paddingHorizontal: 20, paddingBottom: 12 } as const;
