import { useContext, useEffect, useRef } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';
import ReAnimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Text, useTheme } from '../../theme';
import { useReduceMotion } from '../recording/RecordingScreen';
import { bubbleMaxWidth } from './bubbleSize';
import { MarkdownText } from './MarkdownText';
import { ReduceMotionContext, useSettled } from './motion';

export function Bubble({
  from,
  text,
  time,
  read,
  plain,
}: {
  from: 'me' | 'labre';
  text: string;
  time?: string;
  /** 학생이 보낸 가장 최근 말풍선이고 워커가 읽었을 때 */
  read?: boolean;
  /** 템플릿·DB 필드로 만든 문구는 Markdown 없이 그대로 */
  plain?: boolean;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const mine = from === 'me';
  const reduce = useContext(ReduceMotionContext);
  const settled = useSettled();
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }}>
      <View
        style={{
          maxWidth: bubbleMaxWidth(mine, width),
          borderRadius: 20,
          paddingVertical: 10,
          paddingHorizontal: 14,
          backgroundColor: mine ? colors.bubbleOut : colors.bubbleIn,
        }}
      >
        {/* 내 말풍선과 템플릿 문구는 평문 그대로, Labre 답변만 Markdown으로 그린다. */}
        {mine || plain ? (
          <Text style={{ color: mine ? colors.bubbleOutFg : colors.fg }}>{text}</Text>
        ) : (
          <MarkdownText text={text} color={colors.fg} />
        )}
      </View>
      {read ? (
        // 이미 떠 있던 말풍선에 읽음이 붙을 때만 나타나는 움직임. 처음 그릴 때와 동작 줄이기에서는 바로 보인다.
        <ReAnimated.View
          entering={settled && !reduce ? FadeIn.duration(180) : undefined}
          exiting={reduce ? undefined : FadeOut.duration(120)}
        >
          <Text variant="footnote" style={{ color: colors.fg3, textAlign: 'right' }}>
            읽음
          </Text>
        </ReAnimated.View>
      ) : null}
      {time ? (
        <Text variant="footnote" tabular style={{ color: colors.fg3 }}>
          {time}
        </Text>
      ) : null}
    </View>
  );
}

export function DateDivider({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="footnote"
      style={{ color: colors.fg2, fontWeight: '600', textAlign: 'center', marginVertical: 6 }}
    >
      {label}
    </Text>
  );
}

export function SystemChip({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'center',
        minHeight: 28,
        justifyContent: 'center',
        borderRadius: 14,
        paddingVertical: 4,
        paddingHorizontal: 12,
        backgroundColor: colors.fill,
      }}
    >
      <Text variant="footnote" style={{ color: colors.fg2 }}>
        {label}
      </Text>
    </View>
  );
}

const DOTS = 3;

/** 어시스턴트 쪽 '입력 중' 말풍선. 점 3개가 차례로 깜빡이고, 동작 줄이기에서는 멈춘 점이다. */
export function TypingBubble() {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const values = useRef(Array.from({ length: DOTS }, () => new Animated.Value(0.35))).current;
  useEffect(() => {
    if (reduceMotion) {
      values.forEach((v) => v.setValue(0.6));
      return;
    }
    const loops = values.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 360, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.35, duration: 360, useNativeDriver: true }),
          Animated.delay((DOTS - 1 - i) * 160),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [reduceMotion, values]);
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <View
        accessible
        accessibilityLabel="입력 중"
        style={{
          flexDirection: 'row',
          gap: 5,
          borderRadius: 20,
          paddingVertical: 15,
          paddingHorizontal: 16,
          backgroundColor: colors.bubbleIn,
        }}
      >
        {values.map((v, i) => (
          <Animated.View
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: 3.5,
              backgroundColor: colors.fg2,
              opacity: v,
            }}
          />
        ))}
      </View>
    </View>
  );
}
