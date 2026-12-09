import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Settings } from 'react-native';
import { DataProviderRoot, MockProvider, SupabaseProvider } from '../data';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { auth, dataConfig, supabaseTarget } from '../features/auth/appAuth';
import { ConfigErrorScreen } from '../features/auth/ConfigErrorScreen';
import { ConsentProvider } from '../features/onboarding/ConsentContext';
import { OnboardingProvider, useOnboarding } from '../features/onboarding/OnboardingContext';
import { markNoticeSeen, shouldShowNotice } from '../features/onboarding/testerNotice';
import { RecordingProvider } from '../features/recording/RecordingContext';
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
// QA 빌드 전용: -qaRealStudent 1 은 이름·학과·학년이 없는 실학생 모양 데이터를 목 제공자로 그린다(일반 번들에서는 빠진다).
const qaRealStudent =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../data/qaRealStudent') as typeof import('../data/qaRealStudent'))
    : null;
// QA 빌드 전용: -qaWeekFixture proto|empty|noSummary 는 확정 시안의 일정 데이터를 목 제공자로 그린다(일반 번들에서는 빠진다).
const qaWeekFixture =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../data/qaWeekFixture') as typeof import('../data/qaWeekFixture'))
    : null;
// QA 빌드 전용: 목 제공자의 기억 화면 픽스처(일반 번들에서는 빠진다).
const qaMemories =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../data/qaMemories') as typeof import('../data/qaMemories'))
    : null;
// QA 빌드 전용: 목 제공자의 루틴 화면 픽스처(일반 번들에서는 빠진다).
const qaRoutines =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../data/qaRoutines') as typeof import('../data/qaRoutines'))
    : null;
// QA 빌드 전용: 사용량 카드 상태·로그인 화면 장면(D-257, src/qa/qaScenes). 일반 번들에서는 빠진다.
const qaScenes =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../qa/qaScenes') as typeof import('../qa/qaScenes'))
    : null;
// QA 빌드 전용(D-626): Face ID 호출 횟수 배지(접근성 라벨만). 일반 번들에서는 빠진다.
const QaGateBadge =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('../features/vault/QaGateBadge') as typeof import('../features/vault/QaGateBadge'))
        .QaGateBadge
    : null;
const qaGet = (k: string) => Settings.get(k);
const qaUsage = qaScenes?.readQaUsage(qaGet);
const qaSignedOut = qaScenes?.readQaSignedOut(qaGet) ?? false;
const realStudentFixture = qaRealStudent?.readQaRealStudent((k) => Settings.get(k)) ?? false;
const weekFixture = qaWeekFixture?.readQaWeekFixture(qaGet) ?? null;
// 데이터 연결 정보가 없는 일반 Release 빌드는 목 제공자를 만들지 않고 오류 화면만 보인다. QA 전용 -qaConfigError 1 은 그 화면을 강제로 연다.
const misconfigured =
  dataConfig.kind === 'misconfigured' ||
  (process.env.EXPO_PUBLIC_QA === '1' && String(Settings.get('qaConfigError')) === '1');
// 세션 출처와 대상은 appAuth 하나에서 온다(금고 제공자와 같은 값).
const provider = misconfigured
  ? null
  : supabaseTarget
    ? new SupabaseProvider({ ...supabaseTarget, getToken })
    : weekFixture && qaWeekFixture
      ? qaWeekFixture.createQaWeekProvider(weekFixture)
      : realStudentFixture && qaRealStudent
        ? new MockProvider(
            { now: () => qaRealStudent.REAL_STUDENT_NOW },
            qaRealStudent.REAL_STUDENT_PROFILE,
            qaRealStudent.REAL_STUDENT_DATA,
          )
        : new MockProvider(
            { now: () => MOCK_NOW },
            // QA 빌드 전용: -qaNoName 1 은 이름·학과가 없는 실제 로그인 사용자 상태를 목 데이터로 만든다.
            process.env.EXPO_PUBLIC_QA === '1' && String(Settings.get('qaNoName')) === '1'
              ? { name: '', department: null, grade: null }
              : // QA 빌드 전용: -qaDemo 1 은 이미 체험 모드인 계정으로 연다(체험 표시 캡처용).
                process.env.EXPO_PUBLIC_QA === '1' && String(Settings.get('qaDemo')) === '1'
                ? { name: '김한양', department: '융합전자공학부', grade: 1, demo: true }
                : undefined,
            qaMemories && qaRoutines
              ? {
                  memories: qaMemories.QA_MEMORIES,
                  routines: qaRoutines.QA_ROUTINES,
                  // QA 빌드 전용: -qaRest 1 은 워커가 꺼진 상태(대화의 '쉬는 중' 줄)를 목으로 만든다.
                  ...(String(Settings.get('qaRest')) === '1'
                    ? { status: { online: false, paused: false } }
                    : {}),
                  // QA 빌드 전용: -qaUsage 0|37|100|unknown 은 설정 사용량 카드 상태(D-257).
                  ...(qaUsage !== undefined ? { usage: qaUsage } : {}),
                }
              : undefined,
          );

// QA 빌드 전용: launch arg -qaRoute <경로> [-qaOnboarded 1]. 일반 빌드는 EXPO_PUBLIC_QA 치환으로 제거된다.
function QaRoute() {
  const router = useRouter();
  const { finish } = useOnboarding();
  useEffect(() => {
    const route = Settings.get('qaRoute');
    if (typeof route !== 'string' || !route) return;
    if (String(Settings.get('qaOnboarded')) === '1') finish();
    const t = setTimeout(() => router.replace(route as never, { withAnchor: true }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

// 세션이 없으면 로그인 화면만 남긴다. 새 라우트는 여기 보호 목록에 넣는다(wiring-check가 검사). (tabs) 그룹이 탭 4칸과 설정 하위 화면 전체를 지킨다.
function AppStack() {
  const { required, status } = useAuth();
  // QA 빌드 전용: -qaSignedOut 1 은 세션 없이 로그인 화면을 연다(D-257). 일반 빌드에서 qaSignedOut은 항상 false.
  const signedIn = !qaSignedOut && (!required || status === 'signedIn');
  usePushRegistration();
  const router = useRouter();
  // 테스터 빌드(EXPO_PUBLIC_TESTER=1)는 첫 로그인 뒤 안내 한 장을 한 번 연다.
  useEffect(() => {
    if (!signedIn || !shouldShowNotice(Settings)) return;
    markNoticeSeen(Settings);
    router.push('/tester-notice');
  }, [signedIn, router]);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="onboarding/department" />
        <Stack.Screen name="onboarding/notify" />
        <Stack.Screen name="briefing" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="deadline/[id]" />
        <Stack.Screen name="record-done" options={{ presentation: 'modal' }} />
        <Stack.Screen name="exam" />
        <Stack.Screen name="pad" />
        <Stack.Screen name="vault" />
        <Stack.Screen name="memory" />
        <Stack.Screen name="routines" />
        <Stack.Screen name="live" />
        <Stack.Screen name="consent" />
        <Stack.Screen name="tester-notice" options={{ presentation: 'modal' }} />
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
  if (!provider) {
    return (
      <ThemeProvider>
        <ConfigErrorScreen />
      </ThemeProvider>
    );
  }
  return (
    <KeyboardProvider>
      <ThemeProvider>
        <AuthProvider source={appAuthSource}>
          <DataProviderRoot provider={provider}>
            <ConsentProvider>
              <OnboardingProvider>
                <RecordingProvider>
                  {process.env.EXPO_PUBLIC_QA === '1' ? <QaRoute /> : null}
                  <AppStack />
                  {QaGateBadge ? <QaGateBadge /> : null}
                </RecordingProvider>
              </OnboardingProvider>
            </ConsentProvider>
          </DataProviderRoot>
        </AuthProvider>
      </ThemeProvider>
    </KeyboardProvider>
  );
}
