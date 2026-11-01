import { Text as RNText, type TextProps } from 'react-native';
import { LABRE_TYPE } from '../../../../packages/shared/src/tokens';
import { useTheme } from './ThemeProvider';
import { textStyle } from './textStyle';

// keep-all은 lineBreakStrategyIOS="hangul-word"로 옮긴다. iOS 전용 속성이다.
export function Text({
  size = LABRE_TYPE.sizes.body,
  style,
  ...rest
}: TextProps & { size?: number }) {
  const { colors, fontLoaded } = useTheme();
  return (
    <RNText
      lineBreakStrategyIOS="hangul-word"
      {...rest}
      style={[{ color: colors.fg }, textStyle(size, fontLoaded), style]}
    />
  );
}
