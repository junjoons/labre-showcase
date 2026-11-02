import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Settings } from 'react-native';
import { readOnboardingDone, writeOnboardingDone } from './onboardingStore';

const OnboardingContext = createContext<{
  done: boolean;
  finish: () => void;
  reset: () => void;
} | null>(null);

export function useOnboarding() {
  const v = useContext(OnboardingContext);
  if (!v) throw new Error('OnboardingContext 밖');
  return v;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(() => readOnboardingDone(Settings));
  const value = useMemo(() => {
    const save = (next: boolean) => {
      writeOnboardingDone(Settings, next);
      setDone(next);
    };
    return { done, finish: () => save(true), reset: () => save(false) };
  }, [done]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}
