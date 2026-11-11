import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { topEdgePlan } from './glass/glassMode';

/** 위쪽 가장자리 페이드 길이(제목 칩 영역 아래로 번지는 부분) */
export const TOP_FADE = 28;

/**
 * 스크롤 가장자리 효과: 위쪽에서 칩 영역은 바탕색으로 덮고 그 아래로 불투명 -> 투명으로 흐려져 칩·부제 아래 글자 대비를 지킨다(라이트 흰색, 다크 검정).
 * 투명도 줄이기에서는 페이드 대신 불투명 띠(critique P2). `height`는 칩 영역 높이이고, 페이드는 그 아래로 TOP_FADE만큼 더 번진다.
 * 터치는 통과한다. 목록 뒤(칩 앞)에 놓는다.
 */
export function TopEdge({ height }: { height: number }) {
  const { colors, a11y } = useTheme();
  const plan = topEdgePlan(a11y.reduceTransparency);
  if (plan === 'band')
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height,
          backgroundColor: colors.bg,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.sep,
        }}
      />
    );
  const total = height + TOP_FADE;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: total }}
    >
      <Svg width="100%" height={total}>
        <Defs>
          <LinearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} stopOpacity="1" />
            <Stop offset={height / total} stopColor={colors.bg} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={total} fill="url(#edge)" />
      </Svg>
    </View>
  );
}
