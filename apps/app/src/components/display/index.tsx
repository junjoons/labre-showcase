import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text, useTheme } from '../../theme';
import { tagStyle, TOUCH_MIN, type TagTone } from './tagTone';

export { tagStyle, TOUCH_MIN, type TagTone } from './tagTone';

export function GlassButton({
  children,
  onPress,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  label: string;
}) {
  const { colors, scheme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: TOUCH_MIN,
        height: TOUCH_MIN,
        borderRadius: TOUCH_MIN / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.glass,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.glassBorder,
        shadowColor: '#000',
        shadowOpacity: scheme === 'dark' ? 0.4 : 0.06,
        shadowRadius: scheme === 'dark' ? 2 : 10,
        shadowOffset: { width: 0, height: 3 },
      }}
    >
      {children}
    </Pressable>
  );
}

export function StatusTag({ tone, children }: { tone: TagTone; children: string }) {
  const { colors } = useTheme();
  const { color, ...box } = tagStyle(tone, colors);
  return (
    <View
      style={[
        {
          minHeight: 26,
          paddingVertical: 3,
          borderRadius: 7,
          paddingHorizontal: 8,
          justifyContent: 'center',
          alignSelf: 'flex-start',
          borderWidth: 1,
        },
        box,
      ]}
    >
      <Text variant="tag" style={{ color, fontWeight: '700' }}>
        {children}
      </Text>
    </View>
  );
}

export function SourceChip({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        minHeight: 26,
        paddingVertical: 3,
        borderRadius: 11,
        paddingHorizontal: 8,
        justifyContent: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.fill,
      }}
    >
      <Text variant="tag" style={{ color: colors.fg2 }}>
        {children}
      </Text>
    </View>
  );
}

// chat: 대화 안 카드(테두리). inset: 그룹 배경 위 카드.
export function Card({
  children,
  style,
  kind = 'inset',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  kind?: 'chat' | 'inset';
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: kind === 'chat' ? 20 : 18,
          paddingVertical: kind === 'chat' ? 14 : 12,
          paddingHorizontal: 16,
        },
        kind === 'chat' ? { borderWidth: 1, borderColor: colors.sep } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="sectionLabel"
      style={{ color: colors.fg2, fontWeight: '600', marginBottom: 8, paddingHorizontal: 16 }}
    >
      {children}
    </Text>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export function Button({
  variant = 'primary',
  title,
  onPress,
  disabled,
  large,
}: {
  variant?: Variant;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  /** 온보딩 주 버튼처럼 52 높이. */
  large?: boolean;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'secondary'
        ? colors.fill
        : variant === 'destructive'
          ? colors.destructiveSoft
          : 'transparent';
  const fg =
    variant === 'primary'
      ? colors.accentFg
      : variant === 'secondary'
        ? colors.fg
        : variant === 'destructive'
          ? colors.destructive
          : colors.accentText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: large ? 52 : TOUCH_MIN,
        borderRadius: 26,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text variant="headline" style={{ color: fg, fontWeight: '600' }}>
        {title}
      </Text>
    </Pressable>
  );
}
