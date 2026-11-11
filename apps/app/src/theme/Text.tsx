import { Text as RNText, type TextProps } from 'react-native';
import { useTheme } from './ThemeProvider';
import { textStyle, TYPE_SCALE, type TextVariant } from './textStyle';

// keep-all은 lineBreakStrategyIOS="hangul-word"로 옮긴다. iOS 전용 속성이다.
// 글꼴은 지정하지 않는다(시스템 글꼴). 큰 글자는 따르되 변형별 배율 상한을 둔다.
export function Text({
  variant = 'body',
  tabular,
  plain,
  style,
  ...rest
}: TextProps & { variant?: TextVariant; tabular?: boolean; plain?: boolean }) {
  const { colors } = useTheme();
  return (
    <RNText
      lineBreakStrategyIOS="hangul-word"
      maxFontSizeMultiplier={TYPE_SCALE[variant].maxScale}
      {...rest}
      style={[{ color: colors.fg }, textStyle(variant, tabular, plain), style]}
    />
  );
}
