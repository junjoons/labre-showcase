import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

// 와이어프레임 로고 그대로: 60x60, rx 14, 135° #6FD6B4→#147258, 흰 L과 점.
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60" accessibilityElementsHidden>
      <Defs>
        <LinearGradient id="labreLogo" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6FD6B4" />
          <Stop offset="1" stopColor="#147258" />
        </LinearGradient>
      </Defs>
      <Rect width={60} height={60} rx={14} fill="url(#labreLogo)" />
      <Path
        d="M21 16v26h18"
        stroke="#FFFFFF"
        strokeWidth={10}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={42} cy={20} r={4.6} fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}
