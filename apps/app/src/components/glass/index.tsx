import {
  GlassContainer,
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme';
import { glassPlan, type GlassPlan } from './glassMode';

export { glassPlan, type GlassPlan } from './glassMode';

// 규칙(D-88): GlassView와 그 부모에 overflow hidden 금지, GlassView에 opacity 애니메이션 금지(안의 내용만 움직임), 유리 위에 유리 없음.
function useGlassPlan(): GlassPlan {
  const { a11y } = useTheme();
  return glassPlan({
    liquidGlass: isLiquidGlassAvailable(),
    effectApi: isGlassEffectAPIAvailable(),
    reduceTransparency: a11y.reduceTransparency,
    increaseContrast: a11y.increaseContrast,
  });
}

/** 유리 면. API가 없거나 투명도 줄이기면 불투명 면(#EEEEF2 / #2A2A2E) + 0.5px 테두리. */
export function Glass({
  children,
  style,
  interactive,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 실제 버튼에만 켠다. */
  interactive?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const plan = useGlassPlan();
  const border =
    plan.borderWidth > 0
      ? { borderWidth: plan.borderWidth, borderColor: colors.glassBorder }
      : null;
  if (plan.kind === 'glass') {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={scheme}
        isInteractive={!!interactive}
        style={[style, border]}
      >
        {children}
      </GlassView>
    );
  }
  return <View style={[style, { backgroundColor: colors.glassSolid }, border]}>{children}</View>;
}

/** 44·50 원형 유리 버튼(헤더 뒤로·닫기 등). */
export function GlassCircle({
  children,
  onPress,
  label,
  size = 44,
  disabled,
}: {
  children: ReactNode;
  onPress: () => void;
  label: string;
  size?: 44 | 50;
  /** 비활성: 눌리지 않고 접근성 상태가 disabled. 유리 자체의 투명도는 건드리지 않고 안의 아이콘 색으로 흐리게 한다. */
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ width: size, height: size }}
    >
      <Glass
        interactive={!disabled}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </Glass>
    </Pressable>
  );
}

/** 제목·'작업 중' 같은 캡슐. 기본은 누르는 것이 아니라 interactive가 없다. */
export function GlassChip({
  children,
  style,
  interactive,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 칩 전체가 눌리는 버튼일 때만(제목 칩 -> 설정). */
  interactive?: boolean;
}) {
  return (
    <Glass
      interactive={interactive}
      style={[
        {
          minHeight: 36,
          borderRadius: 18,
          paddingHorizontal: 14,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
        },
        style,
      ]}
    >
      {children}
    </Glass>
  );
}

/** 입력창 묶음처럼 유리끼리 가까이 놓일 때 한 덩어리로 섞이게 한다. 대체일 때는 그냥 View. */
export function GlassGroup({
  children,
  style,
  spacing = 10,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  spacing?: number;
}) {
  const plan = useGlassPlan();
  if (plan.kind === 'glass')
    return (
      <GlassContainer spacing={spacing} style={style}>
        {children}
      </GlassContainer>
    );
  return <View style={style}>{children}</View>;
}
