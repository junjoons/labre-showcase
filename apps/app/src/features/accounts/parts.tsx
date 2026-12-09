import { createContext, useContext, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from '../../components/display';
import { buttonStyle } from '../../components/display/partStyles';
import { GlassChip } from '../../components/glass';
import { Icon, type IconName } from '../../components/icons';
import { SPACE, Text, useTheme } from '../../theme';
import { BTN_CONNECTING } from './accountsCopy';
import { PARTS_METRICS, type BiometricKind } from './partsModel';

const GroupCardContext = createContext(false);

/** 현재 줄이 GroupCard 안에 있는지 알려 준다. */
export function useInGroupCard(): boolean {
  return useContext(GroupCardContext);
}

export interface SectionHeaderProps {
  title: string;
  sub?: string;
}

/** 구역 머리: 17/700(줄 22) + 옆 보조 15 fg2, 위 26·아래 8·좌우 20. */
export function SectionHeader({ title, sub }: SectionHeaderProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: SPACE.s,
        paddingTop: PARTS_METRICS.sectionTop,
        paddingBottom: PARTS_METRICS.sectionBottom,
        paddingHorizontal: PARTS_METRICS.screenX,
      }}
    >
      <Text
        variant="chatBodyStrong"
        accessibilityRole="header"
        style={{ fontWeight: '700', lineHeight: 22, color: colors.fg }}
      >
        {title}
      </Text>
      {sub ? (
        <Text variant="meta" style={{ color: colors.fg2 }}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

export interface LockLineProps {
  text: string;
  onPress?: () => void;
}

/** 보안 한 줄 띠: 모서리 16·surface2 면·안쪽 11/12/11/14, 잠금 18(accentText), 글 15 fg2, 쉐브론 16(fg3), 좌우 20 띄움. */
export function LockLine({ text, onPress }: LockLineProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={text}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        marginHorizontal: PARTS_METRICS.screenX,
        borderRadius: PARTS_METRICS.lockLineRadius,
        backgroundColor: colors.surface2,
        paddingTop: PARTS_METRICS.lockLinePadTop,
        paddingRight: PARTS_METRICS.lockLinePadRight,
        paddingBottom: PARTS_METRICS.lockLinePadBottom,
        paddingLeft: PARTS_METRICS.lockLinePadLeft,
        minHeight: PARTS_METRICS.textActionMinHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACE.s,
        opacity: pressed && onPress ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      <Icon name="lock" size={PARTS_METRICS.lockIconSize} color={colors.accentText} />
      <Text variant="meta" style={{ flex: 1, color: colors.fg2 }}>
        {text}
      </Text>
      <Icon name="chevron-right" size={PARTS_METRICS.chevronIconSize} color={colors.fg3} />
    </Pressable>
  );
}

export interface FineNoteProps {
  text: string;
  icon?: IconName;
  center?: boolean;
}

/** 안내 글: 14(줄 20) fg2, 위 10·좌우 20, 왼쪽 선 아이콘 15(fg3) + 간격 6. */
export function FineNote({ text, icon, center }: FineNoteProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        marginTop: PARTS_METRICS.fineNoteTop,
        paddingHorizontal: PARTS_METRICS.screenX,
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: center ? 'center' : 'flex-start',
        gap: PARTS_METRICS.fineNoteIconGap,
      }}
    >
      {icon ? (
        <View style={{ marginTop: 2.5 }} accessibilityElementsHidden>
          <Icon name={icon} size={PARTS_METRICS.fineNoteIconSize} color={colors.fg3} />
        </View>
      ) : null}
      <Text
        variant="footnote"
        style={{
          flexShrink: 1,
          color: colors.fg2,
          textAlign: center ? 'center' : 'left',
        }}
      >
        {text}
      </Text>
    </View>
  );
}

export interface BandAction {
  label: string;
  onPress: () => void;
}

export interface BandProps {
  tone: 'changed' | 'neutral';
  icon: IconName | ReactNode;
  title: string;
  body: string;
  action?: BandAction | ReactNode;
}

function isBandAction(value: BandAction | ReactNode): value is BandAction {
  return typeof value === 'object' && value !== null && 'label' in value && 'onPress' in value;
}

/** 보라/회색 띠: 모서리 18·안쪽 14/16·좌우 16 띄움. changed는 chgBg+chgFg, neutral은 surface2+fg2. */
export function Band({ tone, icon, title, body, action }: BandProps) {
  const { colors } = useTheme();
  const isChanged = tone === 'changed';
  const backgroundColor = isChanged ? colors.chgBg : colors.surface2;
  const titleColor = isChanged ? colors.chgFg : colors.fg;
  const iconColor = isChanged ? colors.chgFg : colors.fg2;

  return (
    <View
      style={{
        marginHorizontal: PARTS_METRICS.bandMarginX,
        borderRadius: PARTS_METRICS.bandRadius,
        paddingVertical: PARTS_METRICS.bandPadY,
        paddingHorizontal: PARTS_METRICS.bandPadX,
        backgroundColor,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.s }}>
        <View style={{ marginTop: 1 }} accessibilityElementsHidden>
          {typeof icon === 'string' ? (
            <Icon name={icon as IconName} size={20} color={iconColor} />
          ) : (
            icon
          )}
        </View>
        <View style={{ flex: 1, gap: SPACE.xs }}>
          <Text variant="subhead" style={{ fontWeight: '700', lineHeight: 22, color: titleColor }}>
            {title}
          </Text>
          <Text variant="meta" style={{ lineHeight: 21, color: colors.fg2 }}>
            {body}
          </Text>
        </View>
      </View>
      {action ? (
        <View style={{ marginTop: PARTS_METRICS.bandActionTop }}>
          {isBandAction(action) ? (
            <Button variant="secondary" title={action.label} onPress={action.onPress} />
          ) : (
            action
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface GroupCardProps {
  children: ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** 묶음 카드: 1px sep 테두리·모서리 22·surface 면, padded면 안쪽 16. */
export function GroupCard({ children, padded, style }: GroupCardProps) {
  const { colors } = useTheme();
  return (
    <GroupCardContext.Provider value={true}>
      <View
        style={[
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.sep,
            borderRadius: PARTS_METRICS.cardRadius,
            overflow: 'hidden',
            ...(padded ? { padding: PARTS_METRICS.groupCardPad } : null),
          },
          style,
        ]}
      >
        {padded ? children : <View style={{ marginBottom: -1 }}>{children}</View>}
      </View>
    </GroupCardContext.Provider>
  );
}

export interface LoginRowAction {
  label: string;
  onPress: () => void;
}

export interface LoginRowProps {
  icon: IconName | ReactNode;
  value: string;
  valueTone?: 'default' | 'changed' | 'secondary';
  valueAccessibilityLabel?: string;
  label: string;
  action?: LoginRowAction;
  divider?: boolean;
}

/** 상세의 로그인 줄: 아이콘 22 fg2, 값 17(줄 22), 아래 라벨 14(줄 19) fg2, 오른쪽 글자 단추(accentText 16/600 높이 44), 구분선 왼쪽 52, 최소 높이 62. */
export function LoginRow({
  icon,
  value,
  valueTone = 'default',
  valueAccessibilityLabel,
  label,
  action,
  divider = true,
}: LoginRowProps) {
  const { colors } = useTheme();
  const valueColor =
    valueTone === 'changed' ? colors.chgFg : valueTone === 'secondary' ? colors.fg2 : colors.fg;

  return (
    <View
      style={{
        minHeight: PARTS_METRICS.loginRowMinHeight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACE.l,
        paddingVertical: 10,
      }}
    >
      <View
        accessibilityElementsHidden
        style={{
          width: PARTS_METRICS.loginRowIconSize,
          marginRight: PARTS_METRICS.loginRowIconGap,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {typeof icon === 'string' ? (
          <Icon name={icon as IconName} size={PARTS_METRICS.loginRowIconSize} color={colors.fg2} />
        ) : (
          icon
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
        <Text
          variant="chatBody"
          accessibilityLabel={valueAccessibilityLabel}
          style={{
            lineHeight: 22,
            color: valueColor,
            fontWeight: valueTone === 'changed' ? '600' : '400',
          }}
        >
          {value}
        </Text>
        <Text variant="footnote" style={{ lineHeight: 19, color: colors.fg2 }}>
          {label}
        </Text>
      </View>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          style={({ pressed }) => ({
            minHeight: PARTS_METRICS.textActionMinHeight,
            paddingHorizontal: SPACE.s,
            marginRight: -SPACE.s,
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
            opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
          })}
        >
          <Text variant="subhead" style={{ fontWeight: '600', color: colors.accentText }}>
            {action.label}
          </Text>
        </Pressable>
      ) : null}
      {divider ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: PARTS_METRICS.loginRowSepInset,
            right: 0,
            height: 1,
            backgroundColor: colors.sep,
          }}
        />
      ) : null}
    </View>
  );
}

export interface ToastProps {
  text: string;
}

/** 완료 토스트: 화면 위 60 가운데, 높이 40·모서리 20·유리(GlassChip), 체크 원 18(accentText), 글 15/600. */
export function Toast({ text }: ToastProps) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: PARTS_METRICS.toastTop,
        left: PARTS_METRICS.screenX,
        right: PARTS_METRICS.screenX,
        alignItems: 'center',
      }}
    >
      <GlassChip
        style={{
          minHeight: PARTS_METRICS.toastHeight,
          borderRadius: PARTS_METRICS.toastRadius,
          paddingHorizontal: SPACE.l,
          paddingVertical: SPACE.s,
          flexDirection: 'row',
          alignItems: 'center',
          gap: SPACE.s,
        }}
      >
        <Icon name="circle-check" size={PARTS_METRICS.toastIconSize} color={colors.accentText} />
        <Text variant="sectionLabel" style={{ color: colors.fg }}>
          {text}
        </Text>
      </GlassChip>
    </View>
  );
}

// 24×24 격자 선 경로. 공용 icons.tsx에 없는 생체 아이콘은 이 파일 안에 둔다.
const BIOMETRIC_PATHS: Record<BiometricKind, readonly string[]> = {
  face: [
    'M3 7V5a2 2 0 0 1 2-2h2',
    'M17 3h2a2 2 0 0 1 2 2v2',
    'M21 17v2a2 2 0 0 1-2 2h-2',
    'M7 21H5a2 2 0 0 1-2-2v-2',
    'M9 9v1.5',
    'M15 9v1.5',
    'M12 9v3.5a.5.5 0 0 1-.5.5H11',
    'M8.5 15.5a4.5 4.5 0 0 0 7 0',
  ],
  finger: [
    'M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4',
    'M14 13.12c0 2.38 0 6.38-1 8.88',
    'M17.29 21.02c.12-.6.43-2.3.5-3.02',
    'M2 12a10 10 0 0 1 18-6',
    'M2 16h.01',
    'M21.8 16c.2-2 .131-5.354 0-6',
    'M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2',
    'M8.65 22c.21-.66.45-1.32.57-2',
    'M9 6.8a6 6 0 0 1 9 5.2v2',
  ],
};

export interface BiometricIconProps {
  kind: BiometricKind;
  size: number;
  color?: string;
}

/** Face ID·지문(Touch ID) 선 아이콘(24×24 격자). */
export function BiometricIcon({ kind, size, color }: BiometricIconProps) {
  const { colors } = useTheme();
  const stroke = color ?? colors.fg;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      {BIOMETRIC_PATHS[kind].map((d) => (
        <Path
          key={d}
          d={d}
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

export interface PrimaryConnectButtonProps {
  label: string;
  biometric?: BiometricKind;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/**
 * 공용 Button 스타일을 감싼 연결 주 단추: 왼쪽에 BiometricIcon 20, busy면 진행 표시와 '넣는 중…'(BTN_CONNECTING).
 * 높이 50(minHeight) 그대로, 누르거나 진행 중일 때 투명도 .88.
 */
export function PrimaryConnectButton({
  label,
  biometric,
  busy,
  disabled,
  onPress,
}: PrimaryConnectButtonProps) {
  const { colors } = useTheme();
  const displayText = busy ? BTN_CONNECTING : label;
  const isDisabled = !!disabled || !!busy;
  const base = buttonStyle({ variant: 'primary', layout: 'block', disabled: isDisabled }, colors);
  const fgColor = typeof base.text.color === 'string' ? base.text.color : colors.accentFg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={displayText}
      accessibilityState={{ disabled: isDisabled, busy: !!busy }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        base.box,
        {
          minHeight: PARTS_METRICS.buttonHeight,
          flexDirection: 'row',
          gap: SPACE.s,
          opacity: busy
            ? PARTS_METRICS.busyOpacity
            : disabled
              ? 0.4
              : pressed
                ? PARTS_METRICS.busyOpacity
                : 1,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={fgColor} />
      ) : biometric ? (
        <BiometricIcon kind={biometric} size={PARTS_METRICS.primaryBiometricSize} color={fgColor} />
      ) : null}
      <Text variant={base.variant} style={base.text}>
        {displayText}
      </Text>
    </Pressable>
  );
}
