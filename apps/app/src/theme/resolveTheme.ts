import type { LabreTheme } from '../../../../packages/shared/src/tokens';
import { APP_COLORS } from './appColors';

export type ThemeMode = 'auto' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export function resolveTheme(
  mode: ThemeMode,
  system: string | null | undefined,
): { scheme: ColorScheme; colors: LabreTheme } {
  const scheme: ColorScheme = mode === 'auto' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return { scheme, colors: APP_COLORS[scheme] };
}
