import { Linking, Pressable, View } from 'react-native';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { SPACE, Text, useTheme } from '../../theme';
import { LoginFields, type LoginValues } from '../vault/LoginFields';
export type { LoginValues };
import {
  BTN_FIND_ACCOUNT,
  connectFormState,
  FIND_ACCOUNT_A11Y_LABEL,
  resolveSiteFindUrl,
  siteUsernamePlaceholder,
} from './connectFormModel';
import { PrimaryConnectButton } from './parts';
import { PARTS_METRICS, type BiometricKind } from './partsModel';

export interface ConnectFormProps {
  site: AccountSiteKey;
  saving: boolean;
  error?: string | null;
  valid: boolean;
  biometric: BiometricKind;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => LoginValues) | null };
  onSubmit: () => void;
  findUrl?: string;
  hostNote?: string;
  /** QA 장면 등에서 비밀번호 칸에 바로 초점을 줄 때만 쓴다. */
  autoFocusPassword?: boolean;
}

const FIND_BUTTON_HEIGHT = 38;

/**
 * 계정 연결 폼: LoginFields(값은 ref에만 두고 이 부품은 읽지 않는다) + 선택적 찾기 링크 + 오류 + 주 연결 단추.
 */
export function ConnectForm({
  site,
  saving,
  error,
  valid,
  biometric,
  onValidChange,
  takeRef,
  onSubmit,
  findUrl,
  hostNote,
  autoFocusPassword,
}: ConnectFormProps) {
  const { colors } = useTheme();
  const state = connectFormState({ valid, saving, error });
  const validFindUrl = resolveSiteFindUrl(site, findUrl);
  const placeholder = siteUsernamePlaceholder(site);

  const handleSubmit = () => {
    if (state.button.disabled) return;
    onSubmit();
  };

  return (
    <View>
      <LoginFields
        onValidChange={onValidChange}
        takeRef={takeRef}
        onSubmit={handleSubmit}
        autoFocusPassword={autoFocusPassword}
        usernamePlaceholder={placeholder}
      />

      {validFindUrl ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={FIND_ACCOUNT_A11Y_LABEL}
          onPress={() => void Linking.openURL(validFindUrl)}
          style={({ pressed }) => ({
            alignSelf: 'flex-end',
            minHeight: FIND_BUTTON_HEIGHT,
            justifyContent: 'center',
            paddingHorizontal: SPACE.xs,
            marginTop: SPACE.xs,
            opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
          })}
        >
          <Text variant="tag" style={{ color: colors.fg2 }}>
            {BTN_FIND_ACCOUNT}
          </Text>
        </Pressable>
      ) : null}

      {state.errorText ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{
            color: colors.destructive,
            marginTop: validFindUrl ? SPACE.xs : SPACE.s,
          }}
        >
          {state.errorText}
        </Text>
      ) : null}

      <View
        style={{
          marginTop: state.errorText || validFindUrl ? SPACE.s : SPACE.m,
        }}
        accessibilityHint={state.button.accessibilityHint}
      >
        <PrimaryConnectButton
          label={state.button.label}
          biometric={biometric}
          busy={state.button.busy}
          disabled={state.button.disabled}
          onPress={handleSubmit}
        />
      </View>

      {hostNote ? (
        <Text
          variant="footnote"
          style={{
            color: colors.fg2,
            marginTop: PARTS_METRICS.fineNoteTop,
            textAlign: 'center',
          }}
        >
          {hostNote}
        </Text>
      ) : null}
    </View>
  );
}
