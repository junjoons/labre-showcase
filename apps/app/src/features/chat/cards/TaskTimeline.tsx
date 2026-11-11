import { useWindowDimensions, View } from 'react-native';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text, useReduceMotion, useTheme } from '../../../theme';
import { stepMotion, timelineRows, type TaskStep, type TimelineDot } from './taskCardModel';

const STATE_LABEL: Record<TimelineDot, string> = { done: '완료', current: '진행 중', next: '다음' };

function Dot({ dot }: { dot: TimelineDot }) {
  const { colors } = useTheme();
  if (dot === 'next')
    return (
      <View
        style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: colors.sep }}
      />
    );
  if (dot === 'done')
    return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.fg3 }} />;
  return <CurrentDot />;
}

function CurrentDot() {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  // 현재 단계: 진한 잉크 점 + 링. 초록은 주요 행동에만 쓴다.
  // 점등은 마운트 때 직접 돌린다(entering은 화면 밖 행에서 시작 값에 멈출 수 있고, scale 0은 접근성 프레임을 깨뜨린다).
  const m = stepMotion(reduce);
  const scale = useSharedValue(m.kind === 'pop' ? 0.6 : 1);
  const opacity = useSharedValue(m.kind === 'fade' ? 0 : 1);
  useEffect(() => {
    scale.value = withTiming(1, { duration: m.ms });
    opacity.value = withTiming(1, { duration: m.ms });
  }, [scale, opacity, m.ms]);
  const lit = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View
      style={[
        {
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: colors.fill,
          alignItems: 'center',
          justifyContent: 'center',
        },
        lit,
      ]}
    >
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colors.fg }} />
    </Animated.View>
  );
}

/** 택배 조회처럼 시각이 찍힌 단계 기록. 행 = 시각(46 고정폭) · 점(18) · 내용. 대화 작업 카드와 라이브 뷰 시트가 같이 쓴다. */
export function TaskTimeline({ steps }: { steps: TaskStep[] }) {
  const { colors } = useTheme();
  // 시각 칸은 46 고정폭이고, 큰 글자에서는 같은 비율로 넓혀 '09:05'가 잘리지 않게 한다(meta 배율 상한 1.5).
  const { fontScale } = useWindowDimensions();
  const timeW = Math.ceil(46 * Math.min(Math.max(fontScale, 1), 1.5));
  return (
    <View style={{ gap: 2 }}>
      {timelineRows(steps).map((r) => (
        <View
          key={`${r.key}-${r.dot}`}
          accessible
          accessibilityLabel={`${r.time ? `${r.time} ` : ''}${r.label}, ${STATE_LABEL[r.dot]}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 }}
        >
          <Text variant="meta" tabular style={{ width: timeW, color: colors.fg3 }}>
            {r.time}
          </Text>
          <View style={{ width: 18, alignItems: 'center', justifyContent: 'center' }}>
            <Dot dot={r.dot} />
          </View>
          <Text
            variant="subhead"
            style={{
              flex: 1,
              color: r.dim ? colors.fg3 : colors.fg,
              fontWeight: r.bold ? '700' : '400',
            }}
          >
            {r.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
