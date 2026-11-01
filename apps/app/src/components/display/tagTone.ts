import type { LabreTheme } from '../../../../../packages/shared/src/tokens';

export type TagTone = 'dday' | 'changed' | 'check' | 'fill' | 'na';

export const TOUCH_MIN = 44;

export function tagStyle(tone: TagTone, c: LabreTheme) {
  switch (tone) {
    case 'dday':
      return {
        color: c.ddFg,
        backgroundColor: c.ddBg,
        borderStyle: 'solid' as const,
        borderColor: 'transparent',
      };
    case 'changed':
      return {
        color: c.chgFg,
        backgroundColor: c.chgBg,
        borderStyle: 'solid' as const,
        borderColor: 'transparent',
      };
    case 'check':
      return {
        color: c.chkFg,
        backgroundColor: c.chkBg,
        borderStyle: 'dashed' as const,
        borderColor: c.chkFg,
      };
    case 'fill':
      return {
        color: c.fg2,
        backgroundColor: c.fill,
        borderStyle: 'solid' as const,
        borderColor: 'transparent',
      };
    case 'na':
      return {
        color: c.fg3,
        backgroundColor: 'transparent',
        borderStyle: 'solid' as const,
        borderColor: c.sep,
      };
  }
}
