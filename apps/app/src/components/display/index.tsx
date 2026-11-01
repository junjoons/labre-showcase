import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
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
  const { colors } = useTheme();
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
        borderWidth: 1,
        borderColor: colors.glassBorder,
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
          height: 24,
          borderRadius: 7,
          paddingHorizontal: 8,
          justifyContent: 'center',
          alignSelf: 'flex-start',
          borderWidth: 1,
        },
        box,
      ]}
    >
      <Text size={12} style={{ color, fontWeight: '700' }}>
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
        height: 22,
        borderRadius: 11,
        paddingHorizontal: 8,
        justifyContent: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.fill,
      }}
    >
      <Text size={12} style={{ color: colors.fg2 }}>
        {children}
      </Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 18,
          paddingVertical: 14,
          paddingHorizontal: 16,
        },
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
    <Text size={13} style={{ color: colors.fg2, fontWeight: '600', marginBottom: 8 }}>
      {children}
    </Text>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost';

export function Button({
  variant = 'primary',
  title,
  onPress,
  disabled,
}: {
  variant?: Variant;
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const bg =
    variant === 'primary' ? colors.accent : variant === 'secondary' ? colors.fill : 'transparent';
  const fg =
    variant === 'primary'
      ? colors.accentFg
      : variant === 'secondary'
        ? colors.fg
        : colors.accentText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: TOUCH_MIN,
        borderRadius: 26,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text style={{ color: fg, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}
