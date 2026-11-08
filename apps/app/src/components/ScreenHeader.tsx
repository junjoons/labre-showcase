import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { GlassButton, TOUCH_MIN } from './display';
import { Icon } from './icons';
import { useTheme } from '../theme';

/** 뒤로|닫기 유리 버튼 줄. 안전 영역은 Screen이 처리한다. */
export function ScreenHeader({
  onPress,
  kind = 'back',
  label,
  trailing,
  center,
}: {
  onPress?: () => void;
  kind?: 'back' | 'close';
  label?: string;
  trailing?: ReactNode;
  /** 버튼과 상관없이 줄 가운데에 놓는다. */
  center?: ReactNode;
}) {
  const { colors } = useTheme();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 2,
        paddingHorizontal: 16,
        paddingBottom: 0,
      }}
    >
      <GlassButton label={label ?? (kind === 'back' ? '뒤로' : '닫기')} onPress={onPress ?? back}>
        <Icon name={kind === 'back' ? 'chevron-left' : 'x'} size={22} color={colors.fg} />
      </GlassButton>
      {center ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 2,
            height: TOUCH_MIN,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {center}
        </View>
      ) : null}
      {trailing}
    </View>
  );
}
