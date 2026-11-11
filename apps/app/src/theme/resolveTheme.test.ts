import { describe, expect, it } from 'vitest';
import { APP_COLORS, APP_COLORS_HC, APP_DARK, APP_LIGHT } from './appColors';
import { resolveTheme } from './resolveTheme';

describe('resolveTheme', () => {
  it('자동은 시스템 설정을 따른다', () => {
    expect(resolveTheme('auto', 'dark')).toEqual({ scheme: 'dark', colors: APP_DARK });
    expect(resolveTheme('auto', 'light')).toEqual({ scheme: 'light', colors: APP_LIGHT });
  });

  it('시스템 값이 없으면 자동은 라이트다', () => {
    expect(resolveTheme('auto', null).scheme).toBe('light');
    expect(resolveTheme('auto', undefined).scheme).toBe('light');
    expect(resolveTheme('auto', 'unspecified').scheme).toBe('light');
  });

  it('직접 고른 값은 시스템 설정보다 우선한다', () => {
    expect(resolveTheme('light', 'dark')).toEqual({ scheme: 'light', colors: APP_LIGHT });
    expect(resolveTheme('dark', 'light')).toEqual({ scheme: 'dark', colors: APP_DARK });
  });

  it('명암 높이기가 켜지면 그 한 벌을 고른다', () => {
    expect(resolveTheme('auto', 'dark', true).colors).toBe(APP_COLORS_HC.dark);
    expect(resolveTheme('light', 'dark', true).colors).toBe(APP_COLORS_HC.light);
    expect(resolveTheme('auto', 'dark', false).colors).toBe(APP_COLORS.dark);
  });
});
