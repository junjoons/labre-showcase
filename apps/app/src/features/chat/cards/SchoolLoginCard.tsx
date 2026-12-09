import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Settings, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import type { SchoolLoginCardVariant } from '../../../../../../packages/shared/src/schema/school-login-card';
import { Card } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { Text, useTheme } from '../../../theme';
import { PrimaryConnectButton } from '../../accounts/parts';
import { PARTS_METRICS, type BiometricKind } from '../../accounts/partsModel';
import { SiteIcon } from '../../accounts/SiteIcon';
import { siteUsernamePlaceholder } from '../../accounts/connectFormModel';
import { readBiometricKind } from '../../vault/biometricKind';
import { LoginFields, type LoginValues } from '../../vault/LoginFields';
import { PasswordField } from '../../vault/PasswordField';
import type { SchoolLoginState } from '../liveModel';
import {
  FORGOT_LABEL,
  LOCK_EXPLAIN,
  NEW_PASSWORD_LABEL,
  RESTORE_LABEL,
  schoolLoginCardView,
} from './schoolLoginCardModel';

export type SchoolLoginTake = () => LoginValues;

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// QA 빌드 전용(D-625): -qaCardFocus 1 이면 카드의 비밀번호 칸에 초점을 줘 키보드가 올라온 모습을 찍는다.
const QA_CARD_FOCUS = process.env.EXPO_PUBLIC_QA === '1' && Boolean(Settings.get('qaCardFocus'));

export interface SchoolLoginCardProps {
  site: string;
  origin?: string;
  variant: SchoolLoginCardVariant;
  /** fix_password 머리에 보일 아이디 힌트(있으면) */
  hint?: string;
  by?: 'student';
  state: SchoolLoginState;
  /** password만 바꾸는 카드(fix_password)는 username 칸이 비어 있는 값을 돌려준다. 비밀번호만 쓴다 */
  onConnect?: (take: SchoolLoginTake) => void;
  onLater?: () => void;
  error?: string | null;
  saving?: boolean;
  /** 이 기기에 금고 키가 없을 때: 카드에서 풀지 않고 연결된 계정 화면으로 보낸다 */
  onOpenVault?: () => void;
  /** 접힌 '연결됨' 줄의 '연결된 계정 보기 ›' */
  onOpenAccounts?: () => void;
  /** 카드 칸(아이디·비밀번호)에 초점이 들어오고 나갈 때. 값은 올리지 않는다(D-622) */
  onFieldFocusChange?: (focused: boolean) => void;
  /** 카드 단추의 아래 끝 y(창 기준)를 지금 재는 함수를 알린다. 카드가 사라지면 null */
  onButtonLayout?: (measure: (() => Promise<number>) | null) => void;
}

const CHAT_PAD_X = 16;

function useBiometric(): BiometricKind {
  const [kind, setKind] = useState<BiometricKind>('face');
  useEffect(() => {
    let live = true;
    void readBiometricKind(LocalAuthentication.supportedAuthenticationTypesAsync).then((k) => {
      if (live) setKind(k);
    });
    return () => {
      live = false;
    };
  }, []);
  return kind;
}

/**
 * 대화 안 계정 연결 카드(P41, D-621 시안 E1·E5·E8·E3).
 * 값은 LoginFields·PasswordField의 ref에만 있고 이 컴포넌트는 꺼내지 않는다. 저장은 상위 처리기(onConnect) 몫이다.
 * 복구 코드는 카드가 아니라 화면 아래 시트가 보인다(ChatScreen).
 */
export function SchoolLoginCard({
  site,
  origin,
  variant,
  hint,
  by,
  state,
  onConnect,
  onLater,
  error,
  saving = false,
  onOpenVault,
  onOpenAccounts,
  onFieldFocusChange,
  onButtonLayout,
}: SchoolLoginCardProps) {
  const { colors } = useTheme();
  const biometric = useBiometric();
  const loginRef = useRef<SchoolLoginTake | null>(null);
  const passwordRef = useRef<(() => string) | null>(null);
  const [valid, setValid] = useState(false);
  const [explain, setExplain] = useState(false);
  const buttonRef = useRef<ComponentRef<typeof View>>(null);
  // 칸 사이를 옮길 때(아이디 -> 비밀번호) blur 뒤 곧바로 focus가 오므로 해제는 잠깐 미뤄 깜빡임을 막는다
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const report = useRef(onButtonLayout);
  report.current = onButtonLayout;
  const notifyFocus = useRef(onFieldFocusChange);
  notifyFocus.current = onFieldFocusChange;
  const handleFocus = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = null;
    report.current?.(() => measureRef.current());
    notifyFocus.current?.(true);
  };
  const handleBlur = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => {
      blurTimer.current = null;
      notifyFocus.current?.(false);
      report.current?.(null);
    }, 50);
  };
  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );
  const measureButton = () =>
    new Promise<number>((resolve) => {
      const node = buttonRef.current;
      if (!node) return resolve(0);
      node.measureInWindow((_x, y, _w, h) => resolve(y + h));
    });
  const measureRef = useRef(measureButton);
  measureRef.current = measureButton;

  const view = schoolLoginCardView({
    site,
    origin,
    variant,
    hint,
    by,
    state,
    valid,
    saving,
    hasOnConnect: Boolean(onConnect),
    hasOnLater: Boolean(onLater),
    error,
  });

  if (view.collapsed) {
    if (view.state === 'done') {
      return (
        <View
          style={{
            alignSelf: 'stretch',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.sep,
            borderRadius: 18,
            paddingTop: 9,
            paddingRight: 6,
            paddingBottom: 9,
            paddingLeft: 12,
          }}
        >
          <Icon name="check" size={16} color={colors.accentText} />
          <Text
            variant="chatBodyStrong"
            numberOfLines={2}
            style={{ flex: 1, fontSize: 16, lineHeight: 22, color: colors.fg }}
          >
            {view.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={view.action}
            disabled={!onOpenAccounts}
            onPress={onOpenAccounts}
            style={({ pressed }) => ({
              minHeight: 36,
              justifyContent: 'center',
              paddingHorizontal: 8,
              opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
            })}
          >
            <Text variant="sectionLabel" style={{ color: colors.accentText }}>
              {view.action}
            </Text>
          </Pressable>
        </View>
      );
    }
    return (
      <Card kind="chat">
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {view.line}
        </Text>
      </Card>
    );
  }

  const handleConnect = () => {
    if (view.connectDisabled || !onConnect) return;
    if (view.passwordOnly) {
      const takePassword = passwordRef.current;
      if (!takePassword) return;
      onConnect(() => ({ username: '', password: takePassword() }));
      return;
    }
    if (!loginRef.current) return;
    onConnect(loginRef.current);
  };

  const handleLater = () => {
    if (view.laterDisabled || !onLater) return;
    onLater();
  };

  const placeholder =
    site === 'hanyang' || site === 'naver' || site === 'google'
      ? siteUsernamePlaceholder(site)
      : undefined;

  return (
    <Card kind="chat" style={{ paddingHorizontal: CHAT_PAD_X }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <SiteIcon site={view.iconSite} size="m" label={view.iconLabel} />
        <View style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
          <Text
            variant="chatBodyStrong"
            numberOfLines={2}
            style={{ fontWeight: '700', lineHeight: 22, color: colors.fg }}
          >
            {view.title}
          </Text>
          {view.subtitle ? (
            <Text
              variant="sectionLabel"
              numberOfLines={2}
              style={{ color: colors.fg2, marginTop: 0 }}
            >
              {view.subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={view.laterLabel}
          disabled={view.laterDisabled}
          onPress={handleLater}
          style={({ pressed }) => ({
            minHeight: 44,
            marginTop: -8,
            marginRight: -8,
            paddingHorizontal: 8,
            justifyContent: 'center',
            opacity: view.laterDisabled ? 0.4 : pressed ? PARTS_METRICS.pressOpacity : 1,
          })}
        >
          <Text variant="sectionLabel" style={{ color: colors.fg2 }}>
            {view.laterLabel}
          </Text>
        </Pressable>
      </View>

      {view.description ? (
        <Text variant="footnote" style={{ color: colors.fg2, marginTop: 8 }}>
          {view.description}
        </Text>
      ) : null}

      <View style={{ marginTop: 12 }} onFocus={handleFocus} onBlur={handleBlur}>
        {view.passwordOnly ? (
          <PasswordField
            label={NEW_PASSWORD_LABEL}
            onValidChange={setValid}
            takeRef={passwordRef}
            autoFocus={QA_CARD_FOCUS}
          />
        ) : (
          <LoginFields
            onValidChange={setValid}
            takeRef={loginRef}
            onSubmit={handleConnect}
            usernamePlaceholder={placeholder}
            autoFocusPassword={QA_CARD_FOCUS}
          />
        )}
      </View>

      {view.forgotUrl ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={FORGOT_LABEL}
          onPress={() => void Linking.openURL(view.forgotUrl!)}
          style={({ pressed }) => ({
            alignSelf: 'flex-end',
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: 4,
            opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
          })}
        >
          <Text variant="sectionLabel" style={{ color: colors.accentText }}>
            {FORGOT_LABEL}
          </Text>
        </Pressable>
      ) : null}

      {view.error ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{ color: colors.destructive, marginTop: 8 }}
        >
          {view.error}
        </Text>
      ) : null}

      <View ref={buttonRef} collapsable={false} style={{ marginTop: 12 }}>
        {onOpenVault ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={RESTORE_LABEL}
            onPress={onOpenVault}
            style={({ pressed }) => ({
              minHeight: 50,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
            })}
          >
            <Text variant="chatBodyStrong" style={{ color: colors.accentText }}>
              {RESTORE_LABEL}
            </Text>
          </Pressable>
        ) : (
          <PrimaryConnectButton
            label={view.connectLabel}
            biometric={biometric}
            busy={saving}
            disabled={view.connectDisabled}
            onPress={handleConnect}
          />
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={view.lockNote}
        accessibilityState={{ expanded: explain }}
        onPress={() => setExplain((v) => !v)}
        style={({ pressed }) => ({
          marginTop: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
        })}
      >
        <Icon name="lock" size={15} color={colors.fg2} />
        <Text variant="footnote" style={{ color: colors.fg2, flex: 1 }}>
          {view.lockNote}
        </Text>
        <Icon name="chevron-right" size={15} color={colors.fg3} />
      </Pressable>
      {explain ? (
        <Text variant="footnote" style={{ color: colors.fg2, marginTop: 6 }}>
          {LOCK_EXPLAIN}
        </Text>
      ) : null}
    </Card>
  );
}
