import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { GlassButton, TOUCH_MIN } from './display';
import { headerTitleStyle } from './display/partStyles';
import { Icon } from './icons';
import { Text, useTheme } from '../theme';

/**
 * 머리띠: 유리 원형 뒤로|닫기 버튼 44(위 2, 왼쪽 16) + (있으면) 가운데 제목 17/600 한 줄.
 * 하위 화면은 내용 첫머리에 큰 제목을 두지 않고 title로 이름을 보인다. 안전 영역은 Screen이 처리한다.
 */
export function ScreenHeader({
  onPress,
  kind = 'back',
  label,
  trailing,
  title,
  center,
}: {
  onPress?: () => void;
  kind?: 'back' | 'close';
  label?: string;
  trailing?: ReactNode;
  /** 하위 화면 이름(가운데 17/600). center를 주면 center가 우선한다. */
  title?: string;
  /** 버튼과 상관없이 줄 가운데에 놓는다. */
  center?: ReactNode;
}) {
  const { colors } = useTheme();
  const t = headerTitleStyle();
  const middle =
    center ??
    (title ? (
      <Text
        variant={t.variant}
        numberOfLines={t.numberOfLines}
        accessibilityRole="header"
        style={t.text}
      >
        {title}
      </Text>
    ) : null);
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
      {middle ? (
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
          {middle}
        </View>
      ) : null}
      {trailing}
    </View>
  );
}
