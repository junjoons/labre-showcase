import { useContext, useEffect, useMemo, useRef } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';
import ReAnimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Text, useReduceMotion, useTheme } from '../../theme';
import { bubbleCorners, bubbleTextVariant, bubbleWidthStyle } from './bubbleSize';
import { a11yText, isRich, parseMarkdown } from './markdown';
import { MarkdownText } from './MarkdownText';
import { ReduceMotionContext, useSettled } from './motion';

export function Bubble({
  from,
  text,
  time,
  read,
  plain,
  status,
}: {
  from: 'me' | 'labre';
  text: string;
  time?: string;
  /** 학생이 보낸 가장 최근 말풍선이고 워커가 읽었을 때 */
  read?: boolean;
  /** 템플릿·DB 필드로 만든 문구는 Markdown 없이 그대로 */
  plain?: boolean;
  /** 작업 카드 바로 위 한 문장 상태 안내: statusLine(17/24) */
  status?: boolean;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const mine = from === 'me';
  const reduce = useContext(ReduceMotionContext);
  const settled = useSettled();
  const variant = bubbleTextVariant(status);
  const markdown = !mine && !plain;
  const blocks = useMemo(() => (markdown ? parseMarkdown(text) : []), [markdown, text]);
  // 여러 문단(묶은 말풍선 포함)을 VoiceOver가 한 번에 읽는다. 링크가 있으면 문단별로 두어 링크를 따로 누른다(D-236)
  const spoken = useMemo(() => (markdown ? a11yText(blocks) : null), [markdown, blocks]);
  // 목록·칩이 든 Labre 말풍선은 대화 줄 폭 전부, 짧은 말은 글 길이만큼(D-194)
  const widthStyle = bubbleWidthStyle({ mine, plain, rich: isRich(blocks), windowWidth: width });
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
        {read ? (
          // 읽음은 보낸 말풍선 왼쪽 아래(카카오톡 위치). 이미 떠 있던 말풍선에 붙을 때만 나타나는 움직임이고,
          // 처음 그릴 때와 동작 줄이기에서는 바로 보인다.
          <ReAnimated.View
            entering={settled && !reduce ? FadeIn.duration(180) : undefined}
            exiting={reduce ? undefined : FadeOut.duration(120)}
          >
            <Text variant="footnote" style={{ color: colors.fg3 }}>
              읽음
            </Text>
          </ReAnimated.View>
        ) : null}
        <View
          accessible={spoken !== null}
          accessibilityLabel={spoken ?? undefined}
          style={{
            flexShrink: 1,
            ...widthStyle,
            ...bubbleCorners(mine),
            paddingVertical: 11,
            paddingHorizontal: 15,
            backgroundColor: mine ? colors.bubbleOut : colors.bubbleIn,
          }}
        >
          {/* 내 말풍선과 템플릿 문구는 평문 그대로, Labre 답변만 Markdown으로 그린다. */}
          {!markdown ? (
            <Text variant={variant} style={{ color: mine ? colors.bubbleOutFg : colors.fg }}>
              {text}
            </Text>
          ) : (
            <MarkdownText blocks={blocks} color={colors.fg} variant={variant} />
          )}
        </View>
      </View>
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
      variant="caption"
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
      <Text variant="caption" style={{ color: colors.fg2 }}>
        {label}
      </Text>
    </View>
  );
}

const DOTS = 3;

/** 어시스턴트 쪽 '작성 중…' 말풍선(점 3개 + 글자). 점이 차례로 깜빡이고, 동작 줄이기에서는 멈춘 점이다. */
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
        accessibilityLabel="작성 중"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          ...bubbleCorners(false),
          paddingVertical: 12,
          paddingHorizontal: 16,
          backgroundColor: colors.bubbleIn,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 5 }}>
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
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          작성 중…
        </Text>
      </View>
    </View>
  );
}
