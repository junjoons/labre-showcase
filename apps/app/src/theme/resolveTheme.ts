import { APP_COLORS, APP_COLORS_HC, type AppTheme } from './appColors';

export type ThemeMode = 'auto' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export function resolveTheme(
  mode: ThemeMode,
  system: string | null | undefined,
  increaseContrast = false,
): { scheme: ColorScheme; colors: AppTheme } {
  const scheme: ColorScheme = mode === 'auto' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return { scheme, colors: (increaseContrast ? APP_COLORS_HC : APP_COLORS)[scheme] };
}
