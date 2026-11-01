import { useFonts } from 'expo-font';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { resolveTheme, type ColorScheme, type ThemeMode } from './resolveTheme';
import { PRETENDARD } from './textStyle';
import type { LabreTheme } from '../../../../packages/shared/src/tokens';

type Theme = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  scheme: ColorScheme;
  colors: LabreTheme;
  fontLoaded: boolean;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('auto');
  const system = useColorScheme();
  // 로딩 중에도 시스템 폰트로 먼저 그린다(font-display: swap).
  const [fontLoaded] = useFonts({
    [PRETENDARD]: require('../../assets/fonts/PretendardVariable.ttf'),
  });
  const value = useMemo(
    () => ({ mode, setMode, fontLoaded, ...resolveTheme(mode, system) }),
    [mode, system, fontLoaded],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme은 ThemeProvider 안에서만 쓴다');
  return theme;
}
