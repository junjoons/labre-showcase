import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { Icon } from '../../components/icons';
import { SPACE, Text, useTheme } from '../../theme';
import { PasswordField } from '../vault/PasswordField';
import { AccountSheet } from './AccountSheet';
import type { BiometricKind } from './partsModel';
import {
  BTN_CANCEL,
  BTN_CLOSE,
  BTN_RECOVERY_ACK,
  BTN_RECOVERY_LATER,
  BTN_RESTORE_LOST,
  CHANGE_PW_FIELD_LABEL,
  CHANGE_PW_NOTE,
  CHANGE_PW_TITLE,
  changePasswordButtonState,
  deleteButtonState,
  deleteDescription,
  deleteTitle,
  normalizeSheetError,
  RECOVERY_SHEET_DESC,
  RECOVERY_SHEET_NOTE,
  RECOVERY_SHEET_TITLE,
  recoveryCodeLayout,
  recoveryGridAccessibilityLabel,
  resolveDeleteSiteKey,
  RESTORE_FIELD_LABEL,
  RESTORE_SHEET_TITLE,
  restoreButtonState,
  restoreDescription,
  SHEET_METRICS,
  STOP_ALL_BULLETS,
  STOP_ALL_SHEET_TITLE,
  STOP_ALL_TIP,
  stopAllButtonState,
} from './sheetsModel';
import { SiteIcon } from './SiteIcon';

const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export interface RecoveryCodeSheetProps {
  visible: boolean;
  code: string;
  onAck: () => void;
  onLater: () => void;
}

/**
 * 복구 코드를 한 번만 보여 주는 시트(시안 C3·E4).
 * prop으로 받은 문자열을 4열 N행 칸으로 그리기만 하고 저장·복사·공유·선택·로그 길을 두지 않는다.
 */
export function RecoveryCodeSheet({ visible, code, onAck, onLater }: RecoveryCodeSheetProps) {
  const { colors } = useTheme();
  const layout = recoveryCodeLayout(code);

  return (
    <AccountSheet
      visible={visible}
      icon={{ name: 'key', tone: 'ok' }}
      title={RECOVERY_SHEET_TITLE}
      description={RECOVERY_SHEET_DESC}
      dismissOnBackdrop={false}
      primary={{ label: BTN_RECOVERY_ACK, tone: 'primary', onPress: onAck }}
      secondary={{ label: BTN_RECOVERY_LATER, tone: 'ghost', onPress: onLater }}
    >
      <View
        accessibilityLabel={recoveryGridAccessibilityLabel(layout.groups.length)}
        style={{
          marginTop: SHEET_METRICS.bodyTop,
          gap: SHEET_METRICS.codeCellGap,
        }}
      >
        {layout.grid.map((row, rowIndex) => (
          <View
            key={`row-${rowIndex}`}
            style={{ flexDirection: 'row', gap: SHEET_METRICS.codeCellGap }}
          >
            {Array.from({ length: layout.columns }, (_, colIndex) => {
              const chunk = row[colIndex];
              if (chunk === undefined) {
                return <View key={`empty-${rowIndex}-${colIndex}`} style={{ flex: 1 }} />;
              }
              return (
                <View
                  key={`cell-${rowIndex}-${colIndex}`}
                  style={{
                    flex: 1,
                    height: SHEET_METRICS.codeCellHeight,
                    borderRadius: SHEET_METRICS.codeCellRadius,
                    backgroundColor: colors.fill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: SPACE.xs,
                  }}
                >
                  <Text
                    variant="title2"
                    selectable={false}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={{
                      fontFamily: MONO_FONT,
                      fontVariant: ['tabular-nums'],
                      fontSize: SHEET_METRICS.codeFontSize,
                      lineHeight: SHEET_METRICS.codeFontSize + 4,
                      fontWeight: '600',
                      letterSpacing: SHEET_METRICS.codeLetterSpacing,
                      color: colors.fg,
                      textAlign: 'center',
                    }}
                  >
                    {chunk}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <Text variant="footnote" style={{ color: colors.fg2, marginTop: SPACE.m }}>
        {RECOVERY_SHEET_NOTE}
      </Text>
    </AccountSheet>
  );
}

export interface ChangePasswordSheetProps {
  visible: boolean;
  siteKey: AccountSiteKey | 'custom';
  siteName: string;
  hint?: string;
  saving: boolean;
  error?: string | null;
  valid: boolean;
  biometric: BiometricKind;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => string) | null };
  onSubmit: () => void;
  onCancel: () => void;
}

/** 비밀번호만 바꾸기 시트(시안 C4). 공용 PasswordField를 감싸고 값 getter를 부르지 않는다. */
export function ChangePasswordSheet({
  visible,
  siteKey,
  siteName,
  hint,
  saving,
  error,
  valid,
  biometric,
  onValidChange,
  takeRef,
  onSubmit,
  onCancel,
}: ChangePasswordSheetProps) {
  const { colors } = useTheme();
  const btn = changePasswordButtonState({ valid, saving });
  const errorText = normalizeSheetError(error);

  const handleSubmit = () => {
    if (btn.disabled) return;
    onSubmit();
  };

  return (
    <AccountSheet
      visible={visible}
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACE.s,
            marginBottom: 10,
          }}
        >
          <SiteIcon site={siteKey} size="s" label={siteName} />
          <Text
            variant="sectionLabel"
            numberOfLines={1}
            style={{ color: colors.fg, flexShrink: 1 }}
          >
            {siteName}
          </Text>
          {hint ? (
            <Text
              variant="meta"
              numberOfLines={1}
              style={{ color: colors.fg2, marginLeft: 'auto' }}
            >
              {hint}
            </Text>
          ) : null}
        </View>
      }
      title={CHANGE_PW_TITLE}
      dismissOnBackdrop={true}
      onDismiss={onCancel}
      keyboardAware
      primary={{
        label: btn.label,
        tone: 'primary',
        biometric,
        busy: btn.busy,
        disabled: btn.disabled,
        onPress: handleSubmit,
      }}
      footer={
        <Text variant="footnote" style={{ color: colors.fg2, marginTop: SPACE.m }}>
          {CHANGE_PW_NOTE}
        </Text>
      }
    >
      <View style={{ marginTop: SHEET_METRICS.bodyTop }}>
        <PasswordField
          label={CHANGE_PW_FIELD_LABEL}
          onValidChange={onValidChange}
          takeRef={takeRef}
          autoFocus
          onSubmit={handleSubmit}
        />
        {errorText ? (
          <Text
            variant="footnote"
            accessibilityRole="alert"
            style={{ color: colors.destructive, marginTop: SPACE.s }}
          >
            {errorText}
          </Text>
        ) : null}
      </View>
    </AccountSheet>
  );
}

export interface StopAllSheetProps {
  visible: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 모든 자동 로그인 멈추기 확인 시트(시안 D1). Face ID 없이 실행하며 바깥 탭으로 닫히지 않는다. */
export function StopAllSheet({ visible, busy, onConfirm, onCancel }: StopAllSheetProps) {
  const { colors } = useTheme();
  const btn = stopAllButtonState({ busy });

  return (
    <AccountSheet
      visible={visible}
      icon={{ name: 'shield-off', tone: 'danger' }}
      title={STOP_ALL_SHEET_TITLE}
      dismissOnBackdrop={false}
      primary={{
        label: btn.label,
        tone: 'danger',
        busy: btn.busy,
        disabled: btn.disabled,
        onPress: onConfirm,
      }}
      secondary={{ label: BTN_CANCEL, tone: 'secondary', onPress: onCancel }}
    >
      <View style={{ marginTop: SHEET_METRICS.bodyTop, gap: SHEET_METRICS.stopListGap }}>
        {STOP_ALL_BULLETS.map((item) => {
          const iconColor =
            item.tone === 'ok'
              ? colors.accentText
              : item.tone === 'danger'
                ? colors.destructive
                : colors.fg2;
          return (
            <View
              key={item.text}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: SHEET_METRICS.stopItemGap,
              }}
            >
              <View style={{ marginTop: 2 }} accessibilityElementsHidden>
                <Icon name={item.icon} size={SHEET_METRICS.stopItemIconSize} color={iconColor} />
              </View>
              <Text
                variant="meta"
                style={{
                  flex: 1,
                  lineHeight: SHEET_METRICS.descLineHeight,
                  color: colors.fg,
                }}
              >
                {item.text}
              </Text>
            </View>
          );
        })}
      </View>

      <Text variant="footnote" style={{ color: colors.fg2, marginTop: SPACE.m }}>
        {STOP_ALL_TIP}
      </Text>
    </AccountSheet>
  );
}

export interface DeleteSheetProps {
  visible: boolean;
  siteKey?: AccountSiteKey | 'custom';
  siteName: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 연결 끊고 지우기 확인 시트(시안 D3). 되돌릴 수 없는 동작이라 바깥 탭으로 닫히지 않는다. */
export function DeleteSheet({
  visible,
  siteKey,
  siteName,
  busy,
  onConfirm,
  onCancel,
}: DeleteSheetProps) {
  const resolvedSiteKey = resolveDeleteSiteKey(siteKey, siteName);
  const btn = deleteButtonState({ busy });

  return (
    <AccountSheet
      visible={visible}
      icon={{ name: 'trash', tone: 'danger' }}
      title={deleteTitle(siteName)}
      description={deleteDescription(resolvedSiteKey, siteName)}
      dismissOnBackdrop={false}
      primary={{
        label: btn.label,
        tone: 'danger',
        busy: btn.busy,
        disabled: btn.disabled,
        onPress: onConfirm,
      }}
      secondary={{ label: BTN_CANCEL, tone: 'secondary', onPress: onCancel }}
    />
  );
}

export interface RestoreSheetProps {
  visible: boolean;
  saving: boolean;
  error?: string | null;
  valid: boolean;
  biometric: BiometricKind;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => string) | null };
  onSubmit: () => void;
  onCancel: () => void;
  /** QA 장면(sheet-restore-lost)에서 '코드를 잃어버렸어요' 안내를 펼친 채 시작할 때만 쓴다. */
  initialLostOpen?: boolean;
}

/**
 * 복구 코드로 되살리기 시트(같은 틀 AccountSheet 재사용).
 * 공용 PasswordField를 '복구 코드' 라벨로 재사용하고 값 getter를 부르지 않는다.
 */
export function RestoreSheet({
  visible,
  saving,
  error,
  valid,
  biometric,
  onValidChange,
  takeRef,
  onSubmit,
  onCancel,
  initialLostOpen = false,
}: RestoreSheetProps) {
  const { colors } = useTheme();
  const [lostOpen, setLostOpen] = useState(initialLostOpen);

  useEffect(() => {
    setLostOpen(initialLostOpen);
  }, [initialLostOpen, visible]);

  const btn = restoreButtonState({ valid, saving });
  const errorText = normalizeSheetError(error);

  const handleSubmit = () => {
    if (btn.disabled) return;
    onSubmit();
  };

  return (
    <AccountSheet
      visible={visible}
      icon={{ name: 'key', tone: 'ok' }}
      title={RESTORE_SHEET_TITLE}
      description={restoreDescription(lostOpen)}
      dismissOnBackdrop={true}
      onDismiss={onCancel}
      keyboardAware
      primary={{
        label: btn.label,
        tone: 'primary',
        biometric,
        busy: btn.busy,
        disabled: btn.disabled,
        onPress: handleSubmit,
      }}
      secondary={
        lostOpen
          ? { label: BTN_CLOSE, tone: 'ghost', onPress: onCancel }
          : { label: BTN_RESTORE_LOST, tone: 'ghost', onPress: () => setLostOpen(true) }
      }
    >
      <View style={{ marginTop: SHEET_METRICS.bodyTop }}>
        <PasswordField
          label={RESTORE_FIELD_LABEL}
          onValidChange={onValidChange}
          takeRef={takeRef}
          onSubmit={handleSubmit}
        />
        {errorText ? (
          <Text
            variant="footnote"
            accessibilityRole="alert"
            style={{ color: colors.destructive, marginTop: SPACE.s }}
          >
            {errorText}
          </Text>
        ) : null}
      </View>
    </AccountSheet>
  );
}
