import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { BOTTOM_FADE, bottomEdgePlan } from './glass/glassMode';

/**
 * 아래쪽 가장자리(D-159). 평소에는 띠가 없고 화면 맨 아래 BOTTOM_FADE만큼만 바탕색이 옅게 짙어진다(대화가 입력창·탭 바 유리 뒤로 이어짐).
 * 투명도 줄이기에서는 입력창·탭 바 영역(overlayHeight) 전체를 바탕색 띠로 덮고 위 가장자리에 0.5px 선(TopEdge band와 같은 규칙).
 * 터치는 통과한다. 목록 앞, 입력창 뒤에 놓는다.
 */
export function BottomEdge({
  overlayHeight,
  color,
}: {
  overlayHeight: number;
  /** 띠·페이드 색. 기본은 화면 바탕(colors.bg), 묶음 바탕 화면은 colors.grouped(D-239). */
  color?: string;
}) {
  const { colors, a11y } = useTheme();
  const base = color ?? colors.bg;
  const plan = bottomEdgePlan(a11y.reduceTransparency, overlayHeight);
  if (plan.kind === 'band')
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: plan.height,
          backgroundColor: base,
          borderTopWidth: 0.5,
          borderTopColor: colors.sep,
        }}
      />
    );
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: plan.height }}
    >
      <Svg width="100%" height={plan.height}>
        <Defs>
          <LinearGradient id="bottomEdge" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={base} stopOpacity="0" />
            <Stop offset="1" stopColor={base} stopOpacity={String(BOTTOM_FADE.maxOpacity)} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={plan.height} fill="url(#bottomEdge)" />
      </Svg>
    </View>
  );
}
