import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, useTheme } from '../../theme';
import { GlassCircle } from '../glass';
import { Icon } from '../icons';
import {
  buttonStyle,
  cardStyle,
  groupStyle,
  noticeStyle,
  sectionLabelStyle,
  undoBandStyle,
  type ButtonLayout,
  type ButtonVariant,
  type CardKind,
  type NoticeTone,
} from './partStyles';
import { tagStyle, TOUCH_MIN, type TagTone } from './tagTone';

export { tagStyle, TOUCH_MIN, type TagTone } from './tagTone';
export type {
  ButtonLayout,
  ButtonVariant,
  CardKind,
  NoticeTone,
  RowTone,
  SheetAction,
} from './partStyles';
export { listEndPadding, TAB_TITLE_VARIANT, UNDO_BAND_MS } from './partStyles';

export function GlassButton({
  children,
  onPress,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  label: string;
}) {
  return (
    <GlassCircle size={TOUCH_MIN} label={label} onPress={onPress}>
      {children}
    </GlassCircle>
  );
}

export type StatusTagTone = TagTone | 'accent';

export function StatusTag({ tone, children }: { tone: StatusTagTone; children: string }) {
  const { colors } = useTheme();
  const { color, ...box } =
    tone === 'accent'
      ? {
          color: colors.accentText,
          backgroundColor: colors.accentSoft,
          borderStyle: 'solid' as const,
          borderColor: 'transparent',
        }
      : tagStyle(tone, colors);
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

// 카드 종류는 partStyles.cardStyle에 있다(chat·inset·panel·bubble). panel·bubble은 옛 녹음 Panel(D-257).
export function Card({
  children,
  style,
  kind = 'inset',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  kind?: CardKind;
}) {
  const { colors } = useTheme();
  return <View style={[cardStyle(kind, colors), style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text variant="sectionLabel" style={sectionLabelStyle(colors)}>
      {children}
    </Text>
  );
}

/** 묶음: (있으면) 이름표(15/600 회색) + 모서리 26 줄 카드 + (있으면) 아래 설명(14 회색). */
export function Group({
  label,
  note,
  children,
}: {
  label?: string;
  note?: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const s = groupStyle(colors);
  return (
    <View>
      {label ? <SectionLabel>{label}</SectionLabel> : null}
      <View style={s.card}>
        <View style={s.rows}>{children}</View>
      </View>
      {note ? (
        <Text variant={s.noteVariant} style={s.note}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/** 버튼 3종(주·보조·위험, 높이 50 캡슐, 17/600) + 글자 버튼 ghost. 위험 채움은 확인 시트의 마지막 한 번만. */
export function Button({
  variant = 'primary',
  layout = 'block',
  title,
  onPress,
  disabled,
  style,
  textStyle,
}: {
  variant?: ButtonVariant;
  /** block(기본): 한 줄 전체. card: 카드 안에 나란히(같은 너비, 두 줄까지). inline: 글 길이만큼 왼쪽. */
  layout?: ButtonLayout;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const base = buttonStyle({ variant, layout, disabled }, colors);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        buttonStyle({ variant, layout, disabled, pressed }, colors).box,
        style,
      ]}
    >
      <Text
        variant={base.variant}
        numberOfLines={base.numberOfLines}
        style={[base.text, textStyle]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/** 알림 띠: 아이콘 + 글 + (있으면) 오른쪽 글자 행동. 콘텐츠 안에 놓인다. 빨강(error)은 실제 오류에만. */
export function Notice({
  tone,
  text,
  actionLabel,
  onAction,
}: {
  tone: NoticeTone;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  const s = noticeStyle(tone, colors);
  return (
    <View accessibilityRole={s.alert ? 'alert' : undefined} style={s.box}>
      <Icon name={tone === 'success' ? 'check' : 'alert'} size={20} color={s.tint} />
      <Text variant="subhead" style={{ flex: 1, color: colors.fg }}>
        {text}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => ({
            minHeight: TOUCH_MIN,
            paddingHorizontal: 8,
            borderRadius: 12,
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text variant="subhead" style={{ color: s.tint, fontWeight: '700' }}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * 되돌리기 띠(기억·알림 루틴 공용): 불투명, 높이 52, 모서리 18, 테두리 1. 부르는 쪽이 보일 때만 그리고 UNDO_BAND_MS 뒤 내린다.
 * 띠가 떠 있는 동안 목록 끝 여백은 listEndPadding(true)로 늘린다.
 */
export function UndoBand({ label = '지웠어요', onUndo }: { label?: string; onUndo: () => void }) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const s = undoBandStyle(colors, scheme, insets.bottom);
  return (
    <View accessibilityLiveRegion="polite" style={s.box}>
      <Text variant={s.labelVariant} style={s.label}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="되돌리기"
        onPress={onUndo}
        style={{ minHeight: TOUCH_MIN, paddingHorizontal: 14, justifyContent: 'center' }}
      >
        <Text variant={s.labelVariant} style={s.action}>
          되돌리기
        </Text>
      </Pressable>
    </View>
  );
}
