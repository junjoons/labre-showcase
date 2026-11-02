import { router } from 'expo-router';
import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';

/** 모든 화면 공통 뒤로 버튼. 터치 영역 44x44, 아이콘은 chevron(22pt). */
export function BackButton({ onPress }: { onPress?: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="뒤로"
      onPress={onPress ?? back}
      style={{
        marginTop: insets.top,
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'flex-start',
      }}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 4 7 12l8 8"
          stroke={colors.accentText}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}
