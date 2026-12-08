import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Icon } from '../../../components/icons';
import { Text, useReduceMotion, useTheme } from '../../../theme';
import { StepIconSwap } from './StepIconSwap';
import { StepSpinner } from './StepSpinner';
import { stepEasing } from './stepsEasing';
import type { StepIconName } from './stepLabels';
import type { StepTag } from './stepText';
import {
  STEP_COLORS,
  STEP_ICON,
  STEP_LINE,
  STEP_LINE_ACTION,
  STEP_MOTION,
  STEP_TAG,
  stepLineColors,
  stepTagColors,
  type StepLineLook,
} from './stepTokens';

/** 줄 하나의 오른쪽 열: 글(건수·시간), 딱지, 또는 글자 버튼('보기', D-549). 모두 코드가 만든 닫힌 글이다. */
export type StepLineRight =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'tag'; readonly tag: StepTag }
  | { readonly kind: 'action'; readonly label: string; readonly onPress: () => void };

/** 이미 계산된 줄 값. 이 부품은 그리기만 한다. */
export interface StepLineValue {
  /** 'spinner'는 도는 고리(실행 중인 줄). */
  readonly icon: StepIconName | 'spinner';
  readonly look: StepLineLook;
  /** 실행 중인 줄: 이름표만 600. */
  readonly running?: boolean;
  readonly label: string;
  readonly sub?: string | null;
  readonly right?: StepLineRight | null;
  /** 화면 낭독 글: 줄 전체가 이 글 하나로 읽힌다. */
  readonly a11y: string;
}

export interface StepLineProps {
  line: StepLineValue;
  /** 첫 줄이면 위 이음선이 없다. */
  first?: boolean;
  /** 방금 새로 생긴 줄(newLineKeys). 마운트될 때만 읽는다: 이음선이 그어지고 줄이 올라온다. */
  enter?: boolean;
}

/** 오른쪽 열(건수·딱지)이 줄이 그려진 뒤 새로 생기면 왼쪽 4에서 제자리로 나타난다. */
function RightIn({ animate, children }: { animate: boolean; children: ReactNode }) {
  const p = useSharedValue(animate ? 0 : 1);
  const m = STEP_MOTION.rightIn;
  useEffect(() => {
    if (animate) p.value = withTiming(1, { duration: m.durationMs, easing: stepEasing(m.easing) });
  }, [animate, m, p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateX: -m.fromX * (1 - p.value) }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** '라브레가 한 일' 줄 하나(D-543, 안 A). */
export function StepLine({ line, first = false, enter = false }: StepLineProps) {
  const { scheme } = useTheme();
  const colors = stepLineColors(scheme, line.look);
  const connector = STEP_LINE.connector;
  const right = line.right ?? null;
  const tag = right?.kind === 'tag' ? stepTagColors(scheme, right.tag.tone) : null;

  // 줄이 처음 그려진 뒤에 일어나는 변화(아이콘 바뀜·오른쪽 글 생김)만 움직인다. 동작 줄이기면 모두 바로 바뀐다.
  const reduce = useReduceMotion();
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);
  const animateLater = settled.current && !reduce;
  const iconKey = line.icon === 'spinner' ? 'spinner' : `${line.icon}:${line.look}`;

  // 새 줄: 이음선이 0→14로 그어지고, 줄은 늦게 시작해 아래에서 올라오며 나타난다.
  const play = enter && !reduce;
  const conn = useSharedValue(play ? 0 : 1);
  const rise = useSharedValue(play ? 0 : 1);
  useEffect(() => {
    if (!play) return;
    const c = STEP_MOTION.connector;
    const l = STEP_MOTION.lineIn;
    conn.value = withTiming(1, { duration: c.durationMs, easing: stepEasing(c.easing) });
    rise.value = withDelay(
      l.delayMs,
      withTiming(1, { duration: l.durationMs, easing: stepEasing(l.curve) }),
    );
  }, [play, conn, rise]);
  const connStyle = useAnimatedStyle(() => ({ height: connector.height * conn.value }));
  const lineStyle = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ translateY: -STEP_MOTION.lineIn.rise * (1 - rise.value) }],
  }));

  const hasAction = right?.kind === 'action';

  return (
    <View
      accessible={!hasAction}
      accessibilityLabel={hasAction ? undefined : line.a11y}
      style={{
        minHeight: STEP_LINE.minHeight,
        justifyContent: 'center',
      }}
    >
      {first ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: connector.left,
              top: connector.top,
              width: connector.width,
              backgroundColor: STEP_COLORS[scheme].line,
            },
            connStyle,
          ]}
        />
      )}
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'center' }, lineStyle]}>
        <View
          accessible={hasAction}
          accessibilityLabel={hasAction ? line.a11y : undefined}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: STEP_LINE.iconCell,
              height: STEP_LINE.iconCell,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <StepIconSwap key={iconKey} animate={animateLater}>
              {line.icon === 'spinner' ? (
                <StepSpinner />
              ) : (
                <Icon
                  name={STEP_ICON[line.icon]}
                  size={STEP_LINE.icon}
                  color={colors.icon}
                  strokeWidth={STEP_LINE.iconStroke}
                />
              )}
            </StepIconSwap>
          </View>
          <Text
            variant="meta"
            plain
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{
              flex: 1,
              marginLeft: STEP_LINE.gap,
              color: colors.label,
              fontSize: STEP_LINE.size,
              lineHeight: STEP_LINE.leading,
              letterSpacing: STEP_LINE.tracking,
              fontWeight: line.running ? STEP_LINE.weightRunning : STEP_LINE.weight,
            }}
          >
            {line.label}
            {line.sub ? (
              <Text
                variant="meta"
                plain
                style={{
                  color: colors.sub,
                  fontSize: STEP_LINE.size,
                  lineHeight: STEP_LINE.leading,
                  letterSpacing: STEP_LINE.tracking,
                  fontWeight: STEP_LINE.weight,
                }}
              >
                {`${STEP_LINE.subSeparator}${line.sub}`}
              </Text>
            ) : null}
          </Text>
        </View>
        {right?.kind === 'text' ? (
          <RightIn animate={animateLater}>
            <Text
              variant="footnote"
              tabular
              style={{
                marginLeft: STEP_LINE.gap,
                color: STEP_COLORS[scheme].fg2,
                fontSize: STEP_LINE.rightSize,
                lineHeight: STEP_LINE.rightLeading,
                fontWeight: STEP_LINE.rightWeight,
              }}
            >
              {right.text}
            </Text>
          </RightIn>
        ) : null}
        {right?.kind === 'tag' && tag ? (
          <RightIn animate={animateLater}>
            <View
              style={{
                marginLeft: STEP_LINE.gap,
                height: STEP_TAG.height,
                paddingHorizontal: STEP_TAG.padH,
                borderRadius: STEP_TAG.radius,
                backgroundColor: tag.bg,
                alignItems: 'center',
                justifyContent: 'center',
                ...(tag.border
                  ? {
                      borderWidth: STEP_TAG.dashWidth,
                      borderStyle: 'dashed',
                      borderColor: tag.border,
                    }
                  : {}),
              }}
            >
              <Text
                variant="tag"
                plain
                style={{
                  color: tag.fg,
                  fontSize: STEP_TAG.size,
                  fontWeight: STEP_TAG.weight,
                  lineHeight: STEP_TAG.size * STEP_TAG.leadingEm,
                }}
              >
                {right.tag.text}
              </Text>
            </View>
          </RightIn>
        ) : null}
        {right?.kind === 'action' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={right.label}
            hitSlop={STEP_LINE_ACTION.hit}
            onPress={right.onPress}
            style={({ pressed }) => ({
              marginLeft: STEP_LINE.gap,
              height: STEP_LINE_ACTION.height,
              paddingHorizontal: STEP_LINE_ACTION.padH,
              justifyContent: 'center',
              opacity: pressed ? STEP_LINE_ACTION.pressedOpacity : 1,
            })}
          >
            <Text
              variant="sectionLabel"
              style={{
                color: STEP_COLORS[scheme].accentText,
                fontSize: STEP_LINE_ACTION.size,
                fontWeight: STEP_LINE_ACTION.weight,
                lineHeight: STEP_LINE_ACTION.leading,
              }}
            >
              {right.label}
            </Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}
