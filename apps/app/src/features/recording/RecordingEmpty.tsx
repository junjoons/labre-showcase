import { View } from 'react-native';
import { Icon, type IconName } from '../../components/icons';
import { SPACE, Text, useTheme } from '../../theme';
import { CourseTile } from './CourseTile';
import { TILE_STROKE } from './courseTokens';
import { EMPTY } from './recordingTokens';
import { useCourseChoices } from './useCourseChoices';

const EMPTY_TITLE = '첫 수업을 녹음해 보세요';
const EMPTY_LEAD = '수업이 끝나면 이렇게 정리해 드려요.';
const EMPTY_MINE_TEXT = '과목마다 모양이 달라서 목록에서 바로 찾아요.';

const EMPTY_FEATURES: readonly {
  readonly icon: IconName;
  readonly title: string;
  readonly sub: string;
}[] = [
  { icon: 'sparkles', title: '요약', sub: '수업 내용을 몇 줄로' },
  { icon: 'calendar', title: '확인할 일정', sub: '수업에서 말로 나온 과제·시험 날짜' },
  { icon: 'flag', title: '중요 표시한 지점', sub: '녹음 중에 누른 자리를 먼저 정리' },
];

/**
 * 녹음 기록이 하나도 없을 때 대기 화면(D-562, 확정 시안 B+).
 * 제목 아래부터 아래 조작 위까지 세로 가운데에 기능 안내 셋과 내 과목 칸 최대 다섯을 보인다.
 */
export function RecordingEmpty() {
  const { colors, scheme } = useTheme();
  const { courses, loaded, failed } = useCourseChoices();
  const shownCourses = loaded && !failed ? courses.slice(0, EMPTY.mine.cols) : [];
  const trailingCols = Math.max(0, EMPTY.mine.cols - shownCourses.length);
  const subColor = colors[EMPTY.lead.colorToken];

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: EMPTY.padX,
        paddingVertical: SPACE.l,
      }}
    >
      <Text
        variant="dateline"
        accessibilityRole="header"
        style={{
          fontSize: EMPTY.title.size,
          lineHeight: EMPTY.title.leading,
          fontWeight: EMPTY.title.weight,
          color: colors.fg,
        }}
      >
        {EMPTY_TITLE}
      </Text>

      <Text
        variant="subhead"
        style={{
          fontSize: EMPTY.lead.size,
          lineHeight: EMPTY.lead.leading,
          marginTop: EMPTY.lead.marginTop,
          color: subColor,
        }}
      >
        {EMPTY_LEAD}
      </Text>

      <View style={{ marginTop: EMPTY.listTop, gap: EMPTY.listGap }}>
        {EMPTY_FEATURES.map((feat) => (
          <View
            key={feat.title}
            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: EMPTY.itemGap }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: EMPTY.box.size,
                height: EMPTY.box.size,
                borderRadius: EMPTY.box.radius,
                backgroundColor: EMPTY.box.ink[scheme],
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon
                name={feat.icon}
                size={EMPTY.box.icon}
                strokeWidth={TILE_STROKE}
                color={EMPTY.box.iconColor}
              />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                variant="chatBodyStrong"
                style={{
                  fontSize: EMPTY.itemTitle.size,
                  lineHeight: EMPTY.itemTitle.leading,
                  fontWeight: EMPTY.itemTitle.weight,
                  color: colors.fg,
                }}
              >
                {feat.title}
              </Text>
              <Text
                variant="meta"
                style={{
                  fontSize: EMPTY.itemSub.size,
                  lineHeight: EMPTY.itemSub.leading,
                  marginTop: EMPTY.itemSub.marginTop,
                  color: colors[EMPTY.itemSub.colorToken],
                }}
              >
                {feat.sub}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {shownCourses.length > 0 ? (
        <View style={{ marginTop: EMPTY.mine.marginTop }}>
          <Text
            variant="meta"
            style={{
              fontSize: EMPTY.mine.text.size,
              lineHeight: EMPTY.mine.text.leading,
              color: subColor,
            }}
          >
            {EMPTY_MINE_TEXT}
          </Text>

          <View
            style={{
              marginTop: EMPTY.mine.rowTop,
              flexDirection: 'row',
              gap: EMPTY.mine.gap,
            }}
          >
            {shownCourses.map((name, i) => (
              <View
                key={`${name}-${i}`}
                accessible
                accessibilityLabel={name}
                style={{ flex: 1, minWidth: 0, alignItems: 'center' }}
              >
                <CourseTile course={name} size={EMPTY.mine.tile} />
                <Text
                  variant="footnote"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{
                    marginTop: EMPTY.mine.labelGap,
                    fontSize: EMPTY.mine.labelSize,
                    lineHeight: EMPTY.mine.labelLeading,
                    color: subColor,
                    textAlign: 'center',
                    width: '100%',
                  }}
                >
                  {name}
                </Text>
              </View>
            ))}
            {Array.from({ length: trailingCols }, (_, i) => (
              <View key={`pad-${i}`} style={{ flex: 1 }} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
