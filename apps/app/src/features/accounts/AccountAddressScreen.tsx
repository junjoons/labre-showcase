import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ACCOUNT_SITES,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { Button } from '../../components/display';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SPACE, Text, useTheme } from '../../theme';
import { AddressField } from '../vault/AddressField';
import { LoginFields, type LoginValues } from '../vault/LoginFields';
import { ROW_ADDRESS } from './accountsCopy';
import {
  ADDRESS_FINE_NOTE,
  ADDRESS_LABEL,
  ADDRESS_LISTED_NOTE,
  ADDRESS_METRICS,
  ADDRESS_SUBTITLE,
  ADDRESS_TRIMMED_NOTE,
  addressOriginLine,
  BTN_OPEN_LISTED,
  type AddressViewState,
} from './addressScreenModel';
import { connectFormState } from './connectFormModel';
import { FineNote, PrimaryConnectButton } from './parts';
import { PARTS_METRICS, type BiometricKind } from './partsModel';
import { SiteIcon } from './SiteIcon';

export interface AccountAddressFormProps {
  saving: boolean;
  error?: string | null;
  valid: boolean;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => LoginValues) | null };
  onSubmit: () => void;
}

export interface AccountAddressScreenProps {
  onBack: () => void;
  addressState: AddressViewState;
  onAddressText: (text: string) => void;
  form: AccountAddressFormProps;
  biometric: BiometricKind;
  onOpenListed: (siteKey: AccountSiteKey) => void;
}

/**
 * 목록에 없는 사이트 주소로 넣기 화면(시안 C6, 순수 UI).
 * 주소 한 칸에 링크를 붙여 넣으면 https origin만 미리보기 카드로 보여 주고 아이디·비밀번호를 받는다.
 */
export function AccountAddressScreen({
  onBack,
  addressState,
  onAddressText,
  form,
  biometric,
  onOpenListed,
}: AccountAddressScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight <= ADDRESS_METRICS.compactHeightLimit;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewportHeightRef = useRef(0);
  const formBottomRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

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

  const formState = connectFormState({
    valid: form.valid,
    saving: form.saving,
    error: form.error,
  });

  const handleSubmit = () => {
    if (formState.button.disabled) return;
    form.onSubmit();
  };

  const headPaddingTop = isCompact ? SPACE.xs : 10;
  const listedSite = addressState.kind === 'preview' ? addressState.listedSite : undefined;
  const listedInfo = listedSite ? ACCOUNT_SITES[listedSite] : undefined;

  return (
    <Screen tone="bg" bottom={false}>
      <ScreenHeader onPress={onBack} />
      <ScrollView
        ref={scrollRef}
        onLayout={handleScrollLayout}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{
          paddingTop: headPaddingTop,
          paddingBottom: Math.max(insets.bottom, 0) + SPACE.xxxl + keyboardHeight,
        }}
      >
        <View style={{ paddingHorizontal: PARTS_METRICS.screenX }}>
          <Text variant="title1" accessibilityRole="header" style={{ color: colors.fg }}>
            {ROW_ADDRESS}
          </Text>
          <Text variant="meta" style={{ color: colors.fg2, marginTop: SPACE.xs }}>
            {ADDRESS_SUBTITLE}
          </Text>

          <Text
            variant="tag"
            style={{
              color: colors.fg2,
              marginTop: ADDRESS_METRICS.labelTop,
              marginBottom: SPACE.s,
            }}
          >
            {ADDRESS_LABEL}
          </Text>

          <AddressField onTextChange={onAddressText} />

          {addressState.kind === 'error' ? (
            <Text
              variant="footnote"
              accessibilityRole="alert"
              style={{ color: colors.destructive, marginTop: SPACE.s }}
            >
              {addressState.message}
            </Text>
          ) : null}

          {addressState.kind === 'preview' ? (
            <View
              style={{
                marginTop: SPACE.m,
                borderRadius: ADDRESS_METRICS.previewRadius,
                borderWidth: 1,
                borderColor: colors.sep,
                backgroundColor: colors.surface,
                paddingVertical: ADDRESS_METRICS.previewPadY,
                paddingHorizontal: ADDRESS_METRICS.previewPadX,
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.m,
              }}
            >
              <SiteIcon
                site={listedSite ?? 'custom'}
                size="m"
                label={listedInfo ? listedInfo.label : addressState.displayDomain}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text
                  variant="bodyStrong"
                  style={{
                    fontWeight: '700',
                    lineHeight: ADDRESS_METRICS.previewDomainLineHeight,
                    color: colors.fg,
                  }}
                >
                  {listedInfo ? listedInfo.label : addressState.displayDomain}
                </Text>
                <Text variant="footnote" plain style={{ color: colors.fg2 }}>
                  {listedInfo ? ADDRESS_LISTED_NOTE : addressOriginLine(addressState.origin)}
                </Text>
                {!listedInfo && addressState.trimmed ? (
                  <Text variant="footnote" style={{ color: colors.accentText }}>
                    {ADDRESS_TRIMMED_NOTE}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}

          {listedSite ? (
            <View style={{ marginTop: ADDRESS_METRICS.buttonTop }}>
              <Button
                variant="primary"
                title={BTN_OPEN_LISTED}
                onPress={() => onOpenListed(listedSite)}
              />
            </View>
          ) : null}

          {addressState.kind === 'preview' && !listedSite ? (
            <View onLayout={handleFormLayout} style={{ marginTop: ADDRESS_METRICS.fieldsTop }}>
              <LoginFields
                onValidChange={form.onValidChange}
                takeRef={form.takeRef}
                onSubmit={handleSubmit}
              />

              {formState.errorText ? (
                <Text
                  variant="footnote"
                  accessibilityRole="alert"
                  style={{ color: colors.destructive, marginTop: SPACE.s }}
                >
                  {formState.errorText}
                </Text>
              ) : null}

              <View
                style={{
                  marginTop: formState.errorText ? SPACE.s : ADDRESS_METRICS.buttonTop,
                }}
                accessibilityHint={formState.button.accessibilityHint}
              >
                <PrimaryConnectButton
                  label={formState.button.label}
                  biometric={biometric}
                  busy={formState.button.busy}
                  disabled={formState.button.disabled}
                  onPress={handleSubmit}
                />
              </View>
            </View>
          ) : null}
        </View>

        {addressState.kind === 'empty' || (addressState.kind === 'preview' && !listedSite) ? (
          <FineNote icon="info" text={ADDRESS_FINE_NOTE} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
