import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { useAuth } from './AuthContext';
import { DeletionNotice } from './DeletionNotice';
import { deletionNotice } from './deletionNoticeStore';
import { createNonce } from './nonce';
import { signInErrorText } from './signInModel';
import { Screen } from '../../components/Screen';

export function SignInScreen() {
  const { colors, scheme } = useTheme();
  const auth = useAuth();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    AppleAuthentication.isAvailableAsync().then(
      (v) => alive && setAvailable(v),
      () => alive && setAvailable(false),
    );
    return () => {
      alive = false;
    };
  }, []);

  const signIn = async () => {
    if (busy || !auth.signInWithApple) return;
    deletionNotice.clear();
    setBusy(true);
    setError(null);
    try {
      const nonce = await createNonce();
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce: nonce.hashed,
      });
      if (!credential.identityToken) throw new Error('identity token 없음');
      await auth.signInWithApple(credential.identityToken, nonce.raw);
    } catch (e) {
      setError(signInErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  const loading = auth.status === 'loading' || available === null;

  return (
    <Screen>
      <View
        style={{
          flex: 1,
          padding: 24,
          justifyContent: 'center',
          gap: 32,
        }}
      >
        <View style={{ gap: 12 }}>
          <Text variant="title2" style={{ fontWeight: '700' }}>
            Labre
          </Text>
          <Text
            variant="title1"
            style={{ fontWeight: '700', lineHeight: 38 }}
            accessibilityRole="header"
          >
            {'로그인하고\n내 마감을 받아 보세요'}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator accessibilityLabel="불러오는 중" />
        ) : available ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={
              scheme === 'dark'
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={12}
            style={{ height: Math.max(TOUCH_MIN, 50), opacity: busy ? 0.5 : 1 }}
            onPress={signIn}
          />
        ) : (
          <Text style={{ color: colors.fg2 }}>이 기기에서는 Apple로 로그인을 쓸 수 없어요.</Text>
        )}

        <DeletionNotice />

        {error ? (
          <Text variant="subhead" style={{ color: colors.fg2 }} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
