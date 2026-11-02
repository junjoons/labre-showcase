import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Settings } from 'react-native';
import {
  DataProviderRoot,
  MockProvider,
  SupabaseProvider,
  readDataConfig,
  type DataEnv,
} from '../data';
import { readQaSession } from '../data/qaSession';
import { OnboardingProvider, useOnboarding } from '../features/onboarding/OnboardingContext';
import { PlanProvider } from '../features/plan/PlanContext';
import { usePushLinks } from '../features/push/usePushLinks';
import { useVaultRefresh } from '../features/vault/useVaultRefresh';
import { ThemeProvider } from '../theme';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_ 값을 번들에 넣는다. 로그인 세션이 붙기 전까지 토큰은 없다.
declare const process: { env: DataEnv & { EXPO_PUBLIC_QA?: string } };
const dataConfig = readDataConfig({
  EXPO_PUBLIC_DATA_PROVIDER: process.env.EXPO_PUBLIC_DATA_PROVIDER,
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});
// 목 데이터(3/2 주 샘플)의 기준일. 목 모드의 모든 화면이 이 시각을 쓴다.
const MOCK_NOW = new Date('2026-03-04T11:12:00+09:00');
// QA 빌드만 launch arg로 가상 학생의 세션을 받는다(일반 빌드는 EXPO_PUBLIC_QA 치환으로 제거된다).
const qaSession = process.env.EXPO_PUBLIC_QA === '1' ? readQaSession((k) => Settings.get(k)) : null;
const provider = qaSession
  ? new SupabaseProvider({
      url: qaSession.url,
      anonKey: qaSession.anonKey,
      getToken: async () => qaSession.token,
    })
  : dataConfig.kind === 'supabase'
    ? new SupabaseProvider({ ...dataConfig, getToken: async () => null })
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

export default function RootLayout() {
  usePushLinks();
  useVaultRefresh();
  return (
    <ThemeProvider>
      <DataProviderRoot provider={provider}>
        <OnboardingProvider>
          <PlanProvider>
            {process.env.EXPO_PUBLIC_QA === '1' ? <QaRoute /> : null}
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="briefing" options={{ presentation: 'fullScreenModal' }} />
              <Stack.Screen name="record-done" options={{ presentation: 'modal' }} />
            </Stack>
          </PlanProvider>
        </OnboardingProvider>
      </DataProviderRoot>
    </ThemeProvider>
  );
}
