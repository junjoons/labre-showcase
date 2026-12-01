import type { KeyValueStore } from '../features/onboarding/onboardingStore';
import type { ThemeMode } from './resolveTheme';

// 화면 테마(자동/라이트/다크)를 기기에 남긴다. 앱에서는 온보딩 완료와 같은 react-native Settings를 넘긴다.
const KEY = 'labre.themeMode';
const MODES: readonly ThemeMode[] = ['auto', 'light', 'dark'];

export function readThemeMode(store: KeyValueStore): ThemeMode {
  const v = store.get(KEY);
  return MODES.find((m) => m === v) ?? 'auto';
}

export const writeThemeMode = (store: KeyValueStore, mode: ThemeMode) => store.set({ [KEY]: mode });
