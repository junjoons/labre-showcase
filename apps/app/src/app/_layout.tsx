import { Stack } from 'expo-router';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { DataProviderRoot, MockProvider } from '../data';
import { PlanProvider } from '../features/plan/PlanContext';
import { usePushLinks } from '../features/push/usePushLinks';
import { Text, ThemeProvider, useTheme } from '../theme';

const provider = new MockProvider({ now: () => new Date() });

// 첫 실행 여부. 영속 저장소는 아직 없어 메모리에만 둔다.
const OnboardingContext = createContext<{ done: boolean; finish: () => void } | null>(null);

export function useOnboarding() {
  const v = useContext(OnboardingContext);
  if (!v) throw new Error('OnboardingContext 밖');
  return v;
}

function OnboardingRoot({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(false);
  const value = useMemo(() => ({ done, finish: () => setDone(true) }), [done]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function Placeholder({ id, title }: { id: string; title: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg,
      }}
    >
      <Text>{id}</Text>
      <Text>{title}</Text>
    </View>
  );
}

export default function RootLayout() {
  usePushLinks();
  return (
    <ThemeProvider>
      <DataProviderRoot provider={provider}>
        <OnboardingRoot>
          <PlanProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="briefing" options={{ presentation: 'fullScreenModal' }} />
              <Stack.Screen name="record-done" options={{ presentation: 'modal' }} />
            </Stack>
          </PlanProvider>
        </OnboardingRoot>
      </DataProviderRoot>
    </ThemeProvider>
  );
}
