import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button } from '../../components/display';
import { buttonStyle } from '../../components/display/partStyles';
import { Icon, type IconName } from '../../components/icons';
import { SPACE, Text, useTheme } from '../../theme';
import { PrimaryConnectButton } from './parts';
import { PARTS_METRICS, type BiometricKind } from './partsModel';
import { BTN_CLOSE, SHEET_METRICS } from './sheetsModel';

export type AccountSheetIconName = IconName | 'key' | 'shield-off';

export interface AccountSheetIcon {
  name: AccountSheetIconName;
  tone: 'ok' | 'danger';
}

export interface AccountSheetPrimary {
  label: string;
  tone: 'primary' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  biometric?: BiometricKind;
  onPress: () => void;
}

export interface AccountSheetSecondary {
  label: string;
  tone: 'secondary' | 'ghost';
  disabled?: boolean;
  onPress: () => void;
}

export interface AccountSheetProps {
  visible: boolean;
  icon?: AccountSheetIcon;
  header?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  primary?: AccountSheetPrimary;
  secondary?: AccountSheetSecondary;
  footer?: ReactNode;
  dismissOnBackdrop: boolean;
  onDismiss?: () => void;
  keyboardAware?: boolean;
}

// 공용 icons.tsx에 없는 열쇠·방패 꺼짐 선 아이콘(24×24 격자). 공용 파일은 고치지 않고 여기 둔다.
function SheetGlyph({
  name,
  size,
  color,
}: {
  name: AccountSheetIconName;
  size: number;
  color: string;
}) {
  if (name === 'key') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
        <Path
          d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={16.5} cy={7.5} r={1} fill={color} />
      </Svg>
    );
  }
  if (name === 'shield-off') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
        <Path
          d="m2 2 20 20"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9.309 3.652A12.252 12.252 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a9.784 9.784 0 0 1-.08 1.264"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return <Icon name={name} size={size} color={color} />;
}

/** 위험 확정 단추(빨간 채움, 높이 50 캡슐). 확인 시트의 마지막 확정 하나에만 쓴다. */
function DangerConfirmButton({
  label,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const isDisabled = !!disabled || !!busy;
  const base = buttonStyle(
    { variant: 'destructive', layout: 'block', disabled: isDisabled },
    colors,
  );
  const fgColor = typeof base.text.color === 'string' ? base.text.color : colors.accentFg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: !!busy }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        buttonStyle(
          { variant: 'destructive', layout: 'block', disabled: isDisabled, pressed },
          colors,
        ).box,
        {
          minHeight: PARTS_METRICS.buttonHeight,
          flexDirection: 'row',
          gap: SPACE.s,
        },
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={fgColor} /> : null}
      <Text variant={base.variant} style={base.text}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * 연결된 계정 공용 시트 틀(시안 C3·C4·D1·D3).
 * 좌우·아래 8 띄움, 모서리 38, surface 면, 안쪽 위 10·좌우 22·아래 30, 아이콘 칸 48×48(모서리 16).
 */
export function AccountSheet({
  visible,
  icon,
  header,
  title,
  description,
  children,
  primary,
  secondary,
  footer,
  dismissOnBackdrop,
  onDismiss,
  keyboardAware,
}: AccountSheetProps) {
  const { colors } = useTheme();

  const iconBg = icon?.tone === 'danger' ? colors.destructiveSoft : colors.accentSoft;
  const iconColor = icon?.tone === 'danger' ? colors.destructive : colors.accentText;

  const sheetCard = (
    <View
      accessibilityViewIsModal
      accessibilityLabel={title}
      style={{
        marginHorizontal: SHEET_METRICS.outerMargin,
        marginBottom: SHEET_METRICS.outerMargin,
        maxHeight: '90%',
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: SHEET_METRICS.radius,
          paddingTop: SHEET_METRICS.padTop,
          paddingHorizontal: SHEET_METRICS.padX,
          paddingBottom: SHEET_METRICS.padBottom,
        }}
      >
        <View
          accessibilityElementsHidden
          style={{
            width: SHEET_METRICS.grabWidth,
            height: SHEET_METRICS.grabHeight,
            borderRadius: SHEET_METRICS.grabRadius,
            alignSelf: 'center',
            backgroundColor: colors.fill,
            marginBottom: SHEET_METRICS.grabBottom,
          }}
        />
        <ScrollView
          style={{ flexGrow: 0 }}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {icon ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: SHEET_METRICS.iconBoxSize,
                height: SHEET_METRICS.iconBoxSize,
                borderRadius: SHEET_METRICS.iconBoxRadius,
                backgroundColor: iconBg,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: SHEET_METRICS.iconBottom,
              }}
            >
              <SheetGlyph name={icon.name} size={SHEET_METRICS.iconSize} color={iconColor} />
            </View>
          ) : null}

          {header}

          <Text variant="title2" accessibilityRole="header" style={{ color: colors.fg }}>
            {title}
          </Text>

          {description ? (
            <Text
              variant="meta"
              style={{
                color: colors.fg2,
                lineHeight: SHEET_METRICS.descLineHeight,
                marginTop: SHEET_METRICS.descTop,
              }}
            >
              {description}
            </Text>
          ) : null}

          {children}

          {primary || secondary ? (
            <View
              style={{
                marginTop: SHEET_METRICS.actionsTop,
                gap: SHEET_METRICS.actionsGap,
              }}
            >
              {primary ? (
                primary.tone === 'danger' ? (
                  <DangerConfirmButton
                    label={primary.label}
                    busy={primary.busy}
                    disabled={primary.disabled}
                    onPress={primary.onPress}
                  />
                ) : primary.biometric || primary.busy ? (
                  <PrimaryConnectButton
                    label={primary.label}
                    biometric={primary.biometric}
                    busy={primary.busy}
                    disabled={primary.disabled}
                    onPress={primary.onPress}
                  />
                ) : (
                  <Button
                    variant="primary"
                    title={primary.label}
                    disabled={primary.disabled}
                    onPress={primary.onPress}
                  />
                )
              ) : null}

              {secondary ? (
                secondary.tone === 'ghost' ? (
                  <Button
                    variant="ghost"
                    title={secondary.label}
                    disabled={secondary.disabled}
                    onPress={secondary.onPress}
                    style={{ minHeight: SHEET_METRICS.ghostButtonHeight }}
                  />
                ) : (
                  <Button
                    variant="secondary"
                    title={secondary.label}
                    disabled={secondary.disabled}
                    onPress={secondary.onPress}
                  />
                )
              ) : null}
            </View>
          ) : null}

          {footer}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissOnBackdrop ? onDismiss : undefined}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
        {dismissOnBackdrop && onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={BTN_CLOSE}
            onPress={onDismiss}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {keyboardAware ? (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            pointerEvents="box-none"
            style={{ flex: 1, justifyContent: 'flex-end' }}
          >
            {sheetCard}
          </KeyboardAvoidingView>
        ) : (
          sheetCard
        )}
      </View>
    </Modal>
  );
}
