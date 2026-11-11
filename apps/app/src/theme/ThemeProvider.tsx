import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { A11yPrefs } from './a11yPrefs';
import type { AppTheme } from './appColors';
import { resolveTheme, type ColorScheme, type ThemeMode } from './resolveTheme';
import { useA11yPrefs } from './useA11yPrefs';

type Theme = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  scheme: ColorScheme;
  colors: AppTheme;
  /** 투명도 줄이기·명암 높이기·동작 줄이기(QA 빌드는 -qaA11y로 강제). colors는 명암 높이기 한 벌을 이미 골랐다. */
  a11y: A11yPrefs;
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('auto');
  const system = useColorScheme();
  const a11y = useA11yPrefs();
  const value = useMemo(
    () => ({ mode, setMode, a11y, ...resolveTheme(mode, system, a11y.increaseContrast) }),
    [mode, system, a11y],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme은 ThemeProvider 안에서만 쓴다');
  return theme;
}

/** 동작 줄이기. 움직임을 끄는 곳(대화 말풍선·키보드 따라가기·녹음 막대)이 쓴다. */
export function useReduceMotion(): boolean {
  return useTheme().a11y.reduceMotion;
}
