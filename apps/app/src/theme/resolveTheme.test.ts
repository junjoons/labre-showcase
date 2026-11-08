import { describe, expect, it } from 'vitest';
import { LABRE_LIGHT } from '../../../../packages/shared/src/tokens';
import { APP_DARK } from './appColors';
import { resolveTheme } from './resolveTheme';

describe('resolveTheme', () => {
  it('자동은 시스템 설정을 따른다', () => {
    expect(resolveTheme('auto', 'dark')).toEqual({ scheme: 'dark', colors: APP_DARK });
    expect(resolveTheme('auto', 'light')).toEqual({ scheme: 'light', colors: LABRE_LIGHT });
  });

  it('시스템 값이 없으면 자동은 라이트다', () => {
    expect(resolveTheme('auto', null).scheme).toBe('light');
    expect(resolveTheme('auto', undefined).scheme).toBe('light');
    expect(resolveTheme('auto', 'unspecified').scheme).toBe('light');
  });

  it('직접 고른 값은 시스템 설정보다 우선한다', () => {
    expect(resolveTheme('light', 'dark')).toEqual({ scheme: 'light', colors: LABRE_LIGHT });
    expect(resolveTheme('dark', 'light')).toEqual({ scheme: 'dark', colors: APP_DARK });
  });
});
