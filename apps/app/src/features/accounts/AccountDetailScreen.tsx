import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { Icon } from '../../components/icons';
import { Switch } from '../../components/input';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SPACE, Text, useTheme } from '../../theme';
import { PasswordField } from '../vault/PasswordField';
import type { ConnectedDetail, DetailView } from './accountDetailModel';
import { BTN_CHANGE_PW, BTN_DELETE, BTN_REENABLE } from './accountsCopy';
import { ConnectForm, type LoginValues } from './ConnectForm';
import {
  autoLoginRowMode,
  BTN_FORGOT_PASSWORD,
  connectSecurityNote,
  DETAIL_METRICS,
  FORGOT_PASSWORD_A11Y_LABEL,
  formatExampleSay,
  heroPaddingTop,
  LABEL_ID,
  LABEL_NEW_PASSWORD,
  LABEL_PASSWORD,
  passwordFixButtonState,
  resolveDetailSiteKey,
  resolveForgotUrl,
  SECTION_AUTO_LOGIN,
  SECTION_EXAMPLES,
  SECTION_LOGIN,
  sectionsFor,
  SECURITY_NOTE_BASE,
  SECURITY_NOTE_MORE,
  statusLineTone,
  type DetailSection,
} from './detailScreenModel';
import {
  Band,
  BiometricIcon,
  FineNote,
  GroupCard,
  LoginRow,
  PrimaryConnectButton,
  SectionHeader,
  Toast,
} from './parts';
import {
  PARTS_METRICS,
  reenableActionLabel,
  SITE_ICON_SIZES,
  type BiometricKind,
} from './partsModel';
import { SiteIcon } from './SiteIcon';

export interface DetailConnectFormProps {
  saving: boolean;
  error?: string | null;
  valid: boolean;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => LoginValues) | null };
  onSubmit: () => void;
  autoFocusPassword?: boolean;
}

export interface DetailPasswordFormProps {
  saving: boolean;
  error?: string | null;
  valid: boolean;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => string) | null };
  onSubmit: () => void;
  autoFocus?: boolean;
}

export interface AccountDetailScreenProps {
  view: DetailView;
  biometric: BiometricKind;
  onBack: () => void;
  form?: DetailConnectFormProps;
  passwordForm?: DetailPasswordFormProps;
  onChangePassword?: () => void;
  onToggleAuto?: (next: boolean) => void;
  onReenable?: () => void;
  onDelete?: () => void;
  onSecurityNote?: () => void;
  toast?: string;
  /** 목록 사이트 키를 명시할 때(생략하면 view에서 추론한다). */
  siteKey?: AccountSiteKey | 'custom';
  /** 비밀번호를 잊었어요 외부 링크(생략하면 사이트 기본 forgotUrl). */
  forgotUrl?: string;
  /** QA 빌드 전용: 연 뒤 맨 아래로 내린 정지 캡처(-qaScrollEnd 1). */
  qaScrollEnd?: boolean;
}

// 공용 icons.tsx에 없는 사용자·열쇠 선 아이콘(24×24 격자). 공용 파일은 고치지 않고 여기 둔다.
function UserIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={7} r={4} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

function KeyIcon({ size, color }: { size: number; color: string }) {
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

/** 36×36 fill 모서리 10 아이콘 칸(cit). */
function ExampleIconTile({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const spec = SITE_ICON_SIZES.list;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: spec.size,
        height: spec.size,
        borderRadius: spec.radius,
        backgroundColor: colors.fill,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {children}
    </View>
  );
}

/**
 * 연결됨 모드의 비밀번호 줄: LoginRow와 같은 규격 위에 점 글자(letterSpacing 1, 24)와
 * 화면 낭독 숨김·'바꾸기' 글자 단추를 얹는다.
 */
function PasswordDotsRow({
  value,
  accessibilityLabel,
  onChangePassword,
}: {
  value: string;
  accessibilityLabel: string;
  onChangePassword?: () => void;
}) {
  const { colors } = useTheme();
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
        <KeyIcon size={PARTS_METRICS.loginRowIconSize} color={colors.fg2} />
      </View>
      <View
        accessible
        accessibilityLabel={accessibilityLabel}
        style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}
      >
        <Text
          variant="chatBody"
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            fontSize: DETAIL_METRICS.passwordDotsFontSize,
            lineHeight: DETAIL_METRICS.passwordDotsLineHeight,
            letterSpacing: DETAIL_METRICS.passwordDotsLetterSpacing,
            color: colors.fg,
          }}
        >
          {value}
        </Text>
        <Text variant="footnote" style={{ lineHeight: 19, color: colors.fg2 }}>
          {LABEL_PASSWORD}
        </Text>
      </View>
      {onChangePassword ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={BTN_CHANGE_PW}
          onPress={onChangePassword}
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
            {BTN_CHANGE_PW}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 연결됨 모드의 보안 한 줄: 자물쇠 아이콘 + 암호화 문구 + '자세히'(accentText·600). */
function SecurityFineNote({ onPress }: { onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${SECURITY_NOTE_BASE} ${SECURITY_NOTE_MORE}`}
      disabled={!onPress}
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
      style={({ pressed }) => ({
        marginTop: PARTS_METRICS.fineNoteTop,
        paddingHorizontal: PARTS_METRICS.screenX,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: PARTS_METRICS.fineNoteIconGap,
        opacity: pressed && onPress ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      <View style={{ marginTop: 2.5 }} accessibilityElementsHidden>
        <Icon name="lock" size={PARTS_METRICS.fineNoteIconSize} color={colors.fg3} />
      </View>
      <Text variant="footnote" style={{ flex: 1, color: colors.fg2 }}>
        {`${SECURITY_NOTE_BASE} `}
        <Text variant="footnote" style={{ color: colors.accentText, fontWeight: '600' }}>
          {SECURITY_NOTE_MORE}
        </Text>
      </Text>
    </Pressable>
  );
}

/**
 * 연결된 계정 상세 화면(순수 UI).
 * 연결됨(B1)·연결 전 폼(B2)·비밀번호 확인(C7) 세 모드를 view에 따라 그린다.
 */
export function AccountDetailScreen({
  view,
  biometric,
  onBack,
  form,
  passwordForm,
  onChangePassword,
  onToggleAuto,
  onReenable,
  onDelete,
  onSecurityNote,
  toast,
  siteKey: siteKeyProp,
  forgotUrl: forgotUrlProp,
  qaScrollEnd,
}: AccountDetailScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight <= DETAIL_METRICS.compactHeightLimit;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewportHeightRef = useRef(0);
  const formBottomRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!qaScrollEnd) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 900);
    return () => clearTimeout(t);
  }, [qaScrollEnd]);

  const scrollFormIntoView = useCallback((kbHeight: number, animated: boolean) => {
    if (kbHeight <= 0) return;
    const formBottom = formBottomRef.current;
    const viewportHeight = viewportHeightRef.current;
    if (formBottom > 0 && viewportHeight > 0) {
      const visibleHeight = viewportHeight - kbHeight;
      const targetY = Math.max(0, formBottom + SPACE.l - visibleHeight);
      if (targetY > 0) {
        scrollRef.current?.scrollTo({ y: targetY, animated });
      }
    } else {
      scrollRef.current?.scrollToEnd({ animated });
    }
  }, []);

  useEffect(() => {
    const onShow = (e: { endCoordinates: { height: number } }) => {
      const h = e.endCoordinates.height;
      setKeyboardHeight(h);
      requestAnimationFrame(() => scrollFormIntoView(h, true));
    };
    const onHide = () => setKeyboardHeight(0);

    const subs = [
      Keyboard.addListener('keyboardWillShow', onShow),
      Keyboard.addListener('keyboardDidShow', onShow),
      Keyboard.addListener('keyboardWillHide', onHide),
      Keyboard.addListener('keyboardDidHide', onHide),
    ];
    return () => {
      for (const s of subs) s.remove();
    };
  }, [scrollFormIntoView]);

  const handleScrollLayout = (e: LayoutChangeEvent) => {
    viewportHeightRef.current = e.nativeEvent.layout.height;
  };

  const handleFormLayout = (e: LayoutChangeEvent) => {
    formBottomRef.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
    if (keyboardHeight > 0) {
      scrollFormIntoView(keyboardHeight, false);
    }
  };

  const siteKey = resolveDetailSiteKey(view, siteKeyProp);
  const resolvedForgotUrl = resolveForgotUrl(siteKey, forgotUrlProp);
  const sections = sectionsFor(view);
  const autoMode = autoLoginRowMode(view);
  const lineTone = statusLineTone(view);
  const topPad = heroPaddingTop(insets.top, isCompact);

  const renderSection = (section: DetailSection): ReactNode => {
    switch (section) {
      case 'hero':
        return (
          <View
            key="hero"
            style={{
              paddingHorizontal: PARTS_METRICS.screenX,
              flexDirection: 'row',
              alignItems: 'center',
              gap: DETAIL_METRICS.heroGap,
            }}
          >
            <SiteIcon site={siteKey} size="l" label={view.name} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="title1" accessibilityRole="header" style={{ color: colors.fg }}>
                {view.name}
              </Text>
              <Text
                variant="subhead"
                style={{
                  fontWeight: '500',
                  lineHeight: 22,
                  color: colors.fg2,
                  marginTop: 2,
                }}
              >
                {view.domain}
              </Text>
            </View>
          </View>
        );

      case 'tasks':
        if (!view.tasks) return null;
        return (
          <Text
            key="tasks"
            variant="chatBody"
            style={{
              lineHeight: DETAIL_METRICS.tasksLineHeight,
              color: colors.fg,
              marginTop: DETAIL_METRICS.tasksTop,
              paddingHorizontal: PARTS_METRICS.screenX,
            }}
          >
            {view.tasks}
          </Text>
        );

      case 'status': {
        if (view.mode !== 'connected' || !view.statusLine || !lineTone) return null;
        const statusColor =
          lineTone === 'accent'
            ? colors.accentText
            : lineTone === 'check'
              ? colors.chkFg
              : colors.fg2;
        return (
          <View
            key="status"
            style={{
              marginTop: view.tasks ? DETAIL_METRICS.statusTop : DETAIL_METRICS.tasksTop,
              paddingHorizontal: PARTS_METRICS.screenX,
              flexDirection: 'row',
              alignItems: 'center',
              gap: DETAIL_METRICS.statusGap,
            }}
          >
            <Icon name="circle-check" size={DETAIL_METRICS.statusIconSize} color={statusColor} />
            <Text variant="sectionLabel" plain style={{ flex: 1, color: statusColor }}>
              {view.statusLine}
            </Text>
          </View>
        );
      }

      case 'passwordBand': {
        if (view.mode !== 'connected' || !view.passwordBand) return null;
        return (
          <View key="passwordBand" style={{ marginTop: SPACE.l }}>
            <Band
              tone="changed"
              icon={
                <Icon name="circle-pause" size={DETAIL_METRICS.bandIconSize} color={colors.chgFg} />
              }
              title={view.passwordBand.title}
              body={view.passwordBand.body}
            />
          </View>
        );
      }

      case 'passwordForm': {
        if (!passwordForm) return null;
        const pwState = passwordFixButtonState({
          valid: passwordForm.valid,
          saving: passwordForm.saving,
          error: passwordForm.error,
        });
        const handlePasswordSubmit = () => {
          if (pwState.button.disabled) return;
          passwordForm.onSubmit();
        };

        return (
          <View
            key="passwordForm"
            onLayout={handleFormLayout}
            style={{ marginTop: SPACE.l, paddingHorizontal: PARTS_METRICS.screenX }}
          >
            <PasswordField
              label={LABEL_NEW_PASSWORD}
              onValidChange={passwordForm.onValidChange}
              takeRef={passwordForm.takeRef}
              autoFocus={passwordForm.autoFocus}
              onSubmit={handlePasswordSubmit}
            />

            {resolvedForgotUrl ? (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={FORGOT_PASSWORD_A11Y_LABEL}
                onPress={() => void Linking.openURL(resolvedForgotUrl)}
                style={({ pressed }) => ({
                  alignSelf: 'flex-end',
                  minHeight: DETAIL_METRICS.forgotButtonHeight,
                  justifyContent: 'center',
                  paddingHorizontal: SPACE.xs,
                  marginTop: SPACE.xs,
                  opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                })}
              >
                <Text variant="tag" style={{ color: colors.fg2 }}>
                  {BTN_FORGOT_PASSWORD}
                </Text>
              </Pressable>
            ) : null}

            {pwState.errorText ? (
              <Text
                variant="footnote"
                accessibilityRole="alert"
                style={{
                  color: colors.destructive,
                  marginTop: resolvedForgotUrl ? SPACE.xs : SPACE.s,
                }}
              >
                {pwState.errorText}
              </Text>
            ) : null}

            <View
              style={{ marginTop: pwState.errorText || resolvedForgotUrl ? SPACE.s : SPACE.m }}
              accessibilityHint={pwState.button.accessibilityHint}
            >
              <PrimaryConnectButton
                label={pwState.button.label}
                biometric={biometric}
                busy={pwState.button.busy}
                disabled={pwState.button.disabled}
                onPress={handlePasswordSubmit}
              />
            </View>
          </View>
        );
      }

      case 'connectForm': {
        if (view.mode !== 'connect') return null;
        return (
          <View key="connectForm" onLayout={handleFormLayout}>
            <SectionHeader title={SECTION_LOGIN} sub={view.loginHost} />
            {form ? (
              <View style={{ paddingHorizontal: PARTS_METRICS.screenX }}>
                <ConnectForm
                  site={siteKey === 'custom' ? 'naver' : siteKey}
                  findUrl={siteKey === 'custom' ? '' : undefined}
                  saving={form.saving}
                  error={form.error}
                  valid={form.valid}
                  biometric={biometric}
                  onValidChange={form.onValidChange}
                  takeRef={form.takeRef}
                  onSubmit={form.onSubmit}
                  autoFocusPassword={form.autoFocusPassword}
                />
              </View>
            ) : null}
          </View>
        );
      }

      case 'login': {
        if (view.mode !== 'connected') return null;
        const connected: ConnectedDetail = view;
        return (
          <View key="login">
            <SectionHeader title={SECTION_LOGIN} />
            <GroupCard style={{ marginHorizontal: PARTS_METRICS.screenX }}>
              <LoginRow
                icon={<UserIcon size={PARTS_METRICS.loginRowIconSize} color={colors.fg2} />}
                value={connected.idLine.value}
                label={LABEL_ID}
                divider
              />
              {connected.passwordLine.tone === 'changed' ? (
                <LoginRow
                  icon={<KeyIcon size={PARTS_METRICS.loginRowIconSize} color={colors.fg2} />}
                  value={connected.passwordLine.value}
                  valueTone="changed"
                  valueAccessibilityLabel={connected.passwordLine.accessibilityLabel}
                  label={LABEL_PASSWORD}
                  divider={false}
                />
              ) : (
                <PasswordDotsRow
                  value={connected.passwordLine.value}
                  accessibilityLabel={connected.passwordLine.accessibilityLabel}
                  onChangePassword={onChangePassword}
                />
              )}
            </GroupCard>
          </View>
        );
      }

      case 'secureNote':
        if (view.mode === 'connect') {
          return (
            <FineNote key="secureNote" icon="lock" text={connectSecurityNote(view.twoFactorNote)} />
          );
        }
        return <SecurityFineNote key="secureNote" onPress={onSecurityNote} />;

      case 'auto': {
        if (view.mode !== 'connected' || autoMode === 'hidden') return null;
        const { autoLogin } = view;
        const isReenable = autoMode === 'reenable';
        return (
          <View key="auto">
            <SectionHeader title={SECTION_AUTO_LOGIN} />
            <GroupCard style={{ marginHorizontal: PARTS_METRICS.screenX }}>
              <View
                style={{
                  minHeight: PARTS_METRICS.rowMinHeight,
                  paddingHorizontal: SPACE.l,
                  paddingVertical: SPACE.m,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: SPACE.m,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
                  <Text variant="chatBodyStrong" style={{ lineHeight: 22, color: colors.fg }}>
                    {autoLogin.title}
                  </Text>
                  <Text
                    variant="footnote"
                    plain
                    style={{
                      lineHeight: 19,
                      color: isReenable ? colors.chkFg : colors.fg2,
                      fontWeight: isReenable ? '600' : '400',
                    }}
                  >
                    {autoLogin.sub}
                  </Text>
                </View>

                {isReenable ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={reenableActionLabel(view.name)}
                    onPress={onReenable}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    style={({ pressed }) => ({
                      minHeight: PARTS_METRICS.actionHeight,
                      borderRadius: PARTS_METRICS.capsuleRadius,
                      backgroundColor: colors.fill,
                      paddingHorizontal: PARTS_METRICS.actionPadX,
                      paddingVertical: 4,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: PARTS_METRICS.actionIconGap,
                      flexShrink: 0,
                      opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                    })}
                  >
                    <BiometricIcon
                      kind={biometric}
                      size={PARTS_METRICS.actionIconSize}
                      color={colors.fg}
                    />
                    <Text
                      variant="tag"
                      style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: colors.fg }}
                    >
                      {BTN_REENABLE}
                    </Text>
                  </Pressable>
                ) : (
                  <View style={{ marginRight: -SPACE.s, flexShrink: 0 }}>
                    <Switch
                      value={autoMode === 'on'}
                      onChange={(next) => onToggleAuto?.(next)}
                      label={autoLogin.title}
                    />
                  </View>
                )}
              </View>
            </GroupCard>
            <FineNote text={autoLogin.note} />
          </View>
        );
      }

      case 'examples': {
        if (view.examples.length === 0) return null;
        return (
          <View key="examples">
            <SectionHeader title={SECTION_EXAMPLES} />
            {view.examples.map((ex, index) => (
              <View
                key={`${ex.title}-${index}`}
                style={{
                  minHeight: PARTS_METRICS.rowMinHeight,
                  paddingHorizontal: PARTS_METRICS.screenX,
                  paddingVertical: SPACE.m,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View style={{ marginRight: PARTS_METRICS.rowIconGap }}>
                  <ExampleIconTile>
                    <Icon
                      name="message-square"
                      size={DETAIL_METRICS.exampleIconSize}
                      color={colors.fg2}
                    />
                  </ExampleIconTile>
                </View>
                <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
                  <Text variant="chatBodyStrong" style={{ lineHeight: 22, color: colors.fg }}>
                    {ex.title}
                  </Text>
                  <Text variant="meta" style={{ color: colors.fg2 }}>
                    {formatExampleSay(ex.say)}
                  </Text>
                </View>
                {index < view.examples.length - 1 ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: PARTS_METRICS.rowSepInset,
                      right: 0,
                      height: 1,
                      backgroundColor: colors.sep,
                    }}
                  />
                ) : null}
              </View>
            ))}
          </View>
        );
      }

      case 'delete':
        return (
          <View key="delete" style={{ marginTop: DETAIL_METRICS.deleteTop, alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={BTN_DELETE}
              onPress={onDelete}
              style={({ pressed }) => ({
                minHeight: PARTS_METRICS.textActionMinHeight,
                paddingHorizontal: SPACE.l,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
              })}
            >
              <Text variant="chatBodyStrong" style={{ color: colors.destructive }}>
                {BTN_DELETE}
              </Text>
            </Pressable>
          </View>
        );

      case 'origin': {
        if (view.mode !== 'connected') return null;
        return (
          <View
            key="origin"
            style={{
              marginTop: PARTS_METRICS.fineNoteTop,
              paddingHorizontal: PARTS_METRICS.screenX,
              alignItems: 'center',
            }}
          >
            <Text variant="footnote" style={{ color: colors.fg3, textAlign: 'center' }}>
              {view.footer}
            </Text>
          </View>
        );
      }
    }
  };

  return (
    <Screen tone="bg" bottom={false}>
      <ScreenHeader onPress={onBack} />
      <ScrollView
        ref={scrollRef}
        onLayout={handleScrollLayout}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{
          paddingTop: topPad,
          paddingBottom: Math.max(insets.bottom, 0) + SPACE.xxxl + keyboardHeight,
        }}
      >
        {sections.map(renderSection)}
      </ScrollView>

      {toast ? <Toast text={toast} /> : null}
    </Screen>
  );
}
