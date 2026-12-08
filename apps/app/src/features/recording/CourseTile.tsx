import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../../theme';
import { courseLook } from './courseIcon';
import { COURSE_ICON_VIEWBOX, COURSE_PATHS, type CoursePathSpec } from './coursePaths';
import { tileSpec, type TileSize } from './courseTokens';

export interface CourseTileProps {
  course: string | null;
  size: TileSize;
  onStage?: boolean;
  /** 고른 과목 캡슐(fg 바탕·bg 글) 안: 칸 바탕은 투명, 아이콘·점선 테두리는 bg 색. */
  inverted?: boolean;
}

/**
 * 과목 칸(D-552, 시안 B+): 아이콘 + 낮은 채도 색, 과목 없음은 점선 칸 + 물음표.
 * 화면 낭독에서는 숨기고 바깥 줄이 과목 이름을 읽는다.
 */
export function CourseTile({ course, size, onStage = false, inverted = false }: CourseTileProps) {
  const { colors, scheme } = useTheme();
  const spec = tileSpec(size, courseLook(course), scheme, onStage);
  const shape: CoursePathSpec = COURSE_PATHS[spec.glyph];
  const bg = inverted ? 'transparent' : spec.bg;
  const fg = inverted ? colors.bg : spec.fg;
  const borderColor = inverted ? colors.bg : spec.borderColor;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: spec.size,
        height: spec.size,
        borderRadius: spec.radius,
        backgroundColor: bg,
        borderWidth: spec.dashed ? spec.borderWidth : 0,
        borderColor: borderColor ?? undefined,
        borderStyle: spec.dashed ? 'dashed' : 'solid',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Svg
        width={spec.icon}
        height={spec.icon}
        viewBox={COURSE_ICON_VIEWBOX}
        fill="none"
        accessibilityElementsHidden
      >
        {shape.paths.map((d) => (
          <Path
            key={d}
            d={d}
            stroke={fg}
            strokeWidth={spec.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {shape.circles?.map((c) => (
          <Circle
            key={`${c.cx}-${c.cy}-${c.r}`}
            cx={c.cx}
            cy={c.cy}
            r={c.r}
            stroke={fg}
            strokeWidth={spec.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )) ?? null}
      </Svg>
    </View>
  );
}
