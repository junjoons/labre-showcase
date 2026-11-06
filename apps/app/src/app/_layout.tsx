import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Settings } from 'react-native';
import { DataProviderRoot, MockProvider, SupabaseProvider } from '../data';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { auth, supabaseTarget } from '../features/auth/appAuth';
import { OnboardingProvider, useOnboarding } from '../features/onboarding/OnboardingContext';
import { PlanProvider } from '../features/plan/PlanContext';
import { withPushCleanup } from '../features/push/pushAuth';
import { unregisterDevicePush } from '../features/push/pushRuntime';
import { usePushLinks } from '../features/push/usePushLinks';
import { usePushRegistration } from '../features/push/usePushRegistration';
import { useVaultRefresh } from '../features/vault/useVaultRefresh';
import { ThemeProvider } from '../theme';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환한다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// 목 데이터(3/2 주 샘플)의 기준일. 목 모드의 모든 화면이 이 시각을 쓴다.
const MOCK_NOW = new Date('2026-03-04T11:12:00+09:00');
const getToken = () => auth.getToken();
// 로그아웃 때 이 기기의 푸시 토큰 행을 먼저 지운다.
const appAuthSource = withPushCleanup(auth, unregisterDevicePush);
// 세션 출처와 대상은 appAuth 하나에서 온다(금고 제공자와 같은 값).
const provider = supabaseTarget
  ? new SupabaseProvider({ ...supabaseTarget, getToken })
  : new MockProvider({ now: () => MOCK_NOW });

// QA 빌드 전용: launch arg -qaRoute <경로> [-qaOnboarded 1]. 일반 빌드는 EXPO_PUBLIC_QA 치환으로 제거된다.
function QaRoute() {
  const router = useRouter();
  const { finish } = useOnboarding();
  useEffect(() => {
    const route = Settings.get('qaRoute');
    if (typeof route !== 'string' || !route) return;
    if (String(Settings.get('qaOnboarded')) === '1') finish();
    const t = setTimeout(() => router.replace(route as never), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

// 세션이 없으면 로그인 화면만 남긴다. 새 라우트는 여기 보호 목록에 넣는다(wiring-check가 검사).
function AppStack() {
  const { required, status } = useAuth();
  const signedIn = !required || status === 'signedIn';
  usePushRegistration();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="onboarding/connect" />
        <Stack.Screen name="onboarding/department" />
        <Stack.Screen name="onboarding/notify" />
        <Stack.Screen name="week" />
        <Stack.Screen name="briefing" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="deadline/[id]" />
        <Stack.Screen name="record" />
        <Stack.Screen name="record-done" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="plan" />
        <Stack.Screen name="exam" />
        <Stack.Screen name="pad" />
        <Stack.Screen name="vault" />
        <Stack.Screen name="live" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  usePushLinks();
  useVaultRefresh();
  return (
    <ThemeProvider>
      <AuthProvider source={appAuthSource}>
        <DataProviderRoot provider={provider}>
          <OnboardingProvider>
            <PlanProvider>
              {process.env.EXPO_PUBLIC_QA === '1' ? <QaRoute /> : null}
              <AppStack />
            </PlanProvider>
          </OnboardingProvider>
        </DataProviderRoot>
      </AuthProvider>
    </ThemeProvider>
  );
}
