import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Text, useReduceMotion, useTheme } from '../../../theme';
import { elapsedText, taskCardView, taskProgress, taskSteps } from './taskCardModel';

/** 시계를 다시 그리는 간격: 1초 단위로 흔들지 않는다 */
const TICK_MS = 5_000;
const SPIN_SIZE = 16;

/** 돌아가는 점(지름 16 고리). 멈출 때(동작 줄이기·직접 해 주실 단계)는 돌지 않는다. */
function Spinner({ spinning }: { spinning: boolean }) {
  const { colors } = useTheme();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!spinning) {
      turn.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spinning, turn]);
  return (
    <Animated.View
      style={{
        width: SPIN_SIZE,
        height: SPIN_SIZE,
        borderRadius: SPIN_SIZE / 2,
        borderWidth: 2,
        borderColor: colors.fill,
        borderTopColor: colors.accentText,
        transform: [
          { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    />
  );
}

function TextButton({ title, onPress }: { title: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={{ top: 3, bottom: 3, left: 4, right: 4 }}
      style={({ pressed }) => ({
        minHeight: 38,
        justifyContent: 'center',
        paddingHorizontal: 6,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="statusLine" style={{ color: colors.accentText, fontWeight: '600' }}>
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * 작업 진행 카드(받은 말풍선 색, 모서리 22). 돌아가는 점 + 경과 시간 + 제목 + 3칸 막대 + 한 줄 상태 + 라이브 뷰·중지(글자 버튼, D-493).
 * 단계 목록은 그리지 않는다(D-262, 내부 도구 이름이 보이지 않게). 라이브 뷰는 볼 화면이 있을 때만(onOpenLive).
 * 그 작업의 승인이 대기 중이거나(actions=false) 멈춘 작업(line=null, D-295)이면 상태 줄·버튼을 숨긴다.
 */
export function TaskCard({
  title,
  line,
  actions = true,
  handoffLive = false,
  onOpenLive,
  onStop,
  stage,
  block,
  startedAtMs,
}: {
  title: string;
  line?: string | null;
  actions?: boolean;
  /** 같은 작업의 넘겨받기 카드가 살아 있다. 라이브 뷰 버튼은 그 카드에만 둔다(D-296) */
  handoffLive?: boolean;
  onOpenLive?: () => void;
  onStop?: () => void;
  /** 요청 단계(D-380). 없으면 기존 한 줄 */
  stage?: string | null;
  block?: { fact_line?: string; student_needed?: boolean } | null;
  startedAtMs?: number;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const ticking = startedAtMs !== undefined && Boolean(line);
  useEffect(() => {
    if (!ticking) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [ticking]);
  const progress = line ? taskProgress({ stage, block, startedAtMs, nowMs }) : null;
  const view = taskCardView({
    line: progress?.line ?? line,
    actions,
    hasOpenLive: Boolean(onOpenLive),
    handoffLive,
    hasStop: Boolean(onStop),
  });
  const hasButtons = view.showOpenLive || view.showStop;
  const steps = view.line ? taskSteps(stage) : null;
  const running =
    view.line !== null && stage !== 'blocked' && !steps?.some((x) => x.state === 'hold');
  const elapsed =
    ticking && startedAtMs !== undefined ? ` · ${elapsedText((nowMs - startedAtMs) / 1000)}` : '';
  return (
    <View style={{ backgroundColor: colors.bubbleIn, borderRadius: 22, padding: 16, gap: 10 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Spinner spinning={running && !reduceMotion} />
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            {`작업 진행${elapsed}`}
          </Text>
        </View>
        <Text variant="chatBodyStrong" style={{ fontWeight: '700' }}>
          {title}
        </Text>
        {steps ? (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {steps.map((x) => (
                <View
                  key={x.label}
                  style={{
                    flex: 1,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: x.state === 'todo' ? colors.fill : colors.accentText,
                  }}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {steps.map((x) => (
                <Text
                  key={x.label}
                  variant="footnote"
                  style={{
                    flex: 1,
                    fontSize: 13,
                    lineHeight: 18,
                    color:
                      x.state === 'active' || x.state === 'hold' ? colors.accentText : colors.fg2,
                    fontWeight: x.state === 'active' || x.state === 'hold' ? '600' : '400',
                  }}
                >
                  {x.label}
                </Text>
              ))}
            </View>
          </View>
        ) : null}
        {view.line ? (
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {view.line}
          </Text>
        ) : null}
        {progress?.slow ? (
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {progress.slow}
          </Text>
        ) : null}
      </View>
      {hasButtons ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: -6 }}>
          {view.showOpenLive && onOpenLive ? (
            <TextButton title="라이브 뷰" onPress={onOpenLive} />
          ) : null}
          {view.showStop && onStop ? <TextButton title="중지" onPress={onStop} /> : null}
        </View>
      ) : null}
    </View>
  );
}
