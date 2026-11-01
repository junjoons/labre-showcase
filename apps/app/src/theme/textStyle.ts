import { LABRE_TYPE } from '../../../../packages/shared/src/tokens';

export const PRETENDARD = 'Pretendard Variable';

export function textStyle(fontSize: number, fontLoaded: boolean) {
  return {
    fontSize,
    lineHeight: Math.round(fontSize * LABRE_TYPE.lineHeightBody),
    letterSpacing: fontSize * LABRE_TYPE.letterSpacingBase,
    fontVariant: ['tabular-nums' as const],
    fontFamily: fontLoaded ? PRETENDARD : undefined,
  };
}
