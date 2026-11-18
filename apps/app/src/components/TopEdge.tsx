import { memo, type ComponentType, type ReactElement } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import MaskedViewNative from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { TOP_BLUR_LAYERS, TOP_TINT, topEdgePlan } from './glass/glassMode';

// masked-view의 타입은 자기 위치에서 react 타입을 못 찾아 JSX로 못 쓴다. 공개 props만 남겨 다시 붙인다.
const MaskedView = MaskedViewNative as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement }
>;

/** 위쪽 가장자리 효과가 칩 영역 아래로 더 번지는 길이 */
export const TOP_FADE = 28;

/**
 * 스크롤 가장자리 효과(D-237, 피클 레퍼런스): 대화가 상태 표시줄 뒤까지 올라가고, 위쪽 띠에서 글자가 사라지지 않고 흐릿하게 비친다.
 * 네이티브 블러(expo-blur, UIVisualEffectView) 층 여러 장을 세로 그라데이션 마스크로 겹쳐 위로 갈수록 세게 흐린다(TOP_BLUR_LAYERS).
 * 그 위에 위쪽만 아주 옅은 바탕색(TOP_TINT)을 더해 상태 표시줄·칩 글자 대비를 지킨다. 아래 끝은 마스크가 0으로 끝나 선이 없다.
 * 투명도 줄이기에서는 불투명 띠(critique P2). `height`는 칩 영역(상태 표시줄 포함) 높이이고 효과는 그 아래로 TOP_FADE만큼 더 번진다.
 * 터치는 통과한다. 목록 뒤(칩 앞)에 놓는다. 스크롤과 무관한 값만 받으므로 스크롤 중에는 다시 그려지지 않는다.
 */
export const TopEdge = memo(function TopEdge({
  height,
  color,
}: {
  height: number;
  /** 띠·옅은 바탕색. 기본은 화면 바탕(colors.bg), 묶음 바탕 화면은 colors.grouped(D-239). */
  color?: string;
}) {
  const { colors, scheme, a11y } = useTheme();
  const base = color ?? colors.bg;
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
          backgroundColor: base,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.sep,
        }}
      />
    );
  const total = height + TOP_FADE;
  const tint = scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight';
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: total }}
    >
      {TOP_BLUR_LAYERS.map((l, i) => (
        <MaskedView
          key={i}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          maskElement={<Fade id={`m${i}`} total={total} solidTo={l.solidTo} clearAt={l.clearAt} />}
        >
          <BlurView tint={tint} intensity={l.intensity} style={StyleSheet.absoluteFill} />
        </MaskedView>
      ))}
      <View style={StyleSheet.absoluteFill}>
        <Fade
          id="tint"
          total={total}
          solidTo={0}
          clearAt={TOP_TINT.clearAt}
          color={base}
          opacity={TOP_TINT.maxOpacity}
        />
      </View>
    </View>
  );
});

/** 위에서 아래로: 0~solidTo는 opacity, clearAt에서 0. 마스크로 쓸 때는 알파만 의미가 있다. */
function Fade({
  id,
  total,
  solidTo,
  clearAt,
  color = '#000',
  opacity = 1,
}: {
  id: string;
  total: number;
  solidTo: number;
  clearAt: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <Svg width="100%" height={total}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset={solidTo} stopColor={color} stopOpacity={opacity} />
          <Stop offset={clearAt} stopColor={color} stopOpacity="0" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height={total} fill={`url(#${id})`} />
    </Svg>
  );
}
