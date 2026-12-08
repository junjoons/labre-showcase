import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '../../../components/icons';
import { Text, useReduceMotion, useTheme } from '../../../theme';
import { StepIconSwap } from './StepIconSwap';
import { StepSpinner } from './StepSpinner';
import { stepEasing } from './stepsEasing';
import { STEP_COLORS, STEP_HEAD, STEP_MOTION } from './stepTokens';

export interface StepsHeadProps {
  /** 머리 아이콘: 진행·기다림은 도는 고리, 멈춤·중간에 멈춤은 circle-pause, 끝남은 circle-check. */
  iconKind: 'running' | 'waiting' | 'blocked' | 'approval' | 'done' | 'stopped';
  /** 이미 계산된 머리 글(시간이 든 글 포함). */
  text: string;
  /** 낭독용 머리 글(시간 없는 글). */
  a11yText: string;
  open: boolean;
  /** 시간 글이 든 머리 글은 낭독에서 뺀다. */
  textHasTime?: boolean;
  onToggle: () => void;
  /** 있을 때만 오른쪽 끝 '중지'가 나온다. */
  onStop?: () => void;
}

/** '라브레가 한 일' 머리 줄(D-543, 안 A). StepsFold가 대화에 붙인다(D-546). */
export function StepsHead({
  iconKind,
  text,
  a11yText,
  open,
  textHasTime = false,
  onToggle,
  onStop,
}: StepsHeadProps) {
  const { scheme } = useTheme();
  const c = STEP_COLORS[scheme];
  const reduce = useReduceMotion();

  // 머리 아이콘이 바뀔 때(고리 → 체크·쉼표)만 움직인다. 처음 그릴 때는 바로 그린다.
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);

  // 화살표는 펼침·접음에 따라 회전한다. 동작 줄이기면 바로 돈다.
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    const m = STEP_MOTION.chevron;
    turn.value = reduce
      ? open
        ? 1
        : 0
      : withTiming(open ? 1 : 0, { duration: m.durationMs, easing: stepEasing(m.curve) });
  }, [open, reduce, turn]);
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 180}deg` }],
  }));

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={a11yText}
        hitSlop={STEP_HEAD.hit}
        onPress={onToggle}
        style={({ pressed }) => ({
          height: STEP_HEAD.height,
          flexDirection: 'row',
          alignItems: 'center',
          flexShrink: 1,
          opacity: pressed ? STEP_HEAD.pressedOpacity : 1,
        })}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: STEP_HEAD.iconCell,
            height: STEP_HEAD.iconCell,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <StepIconSwap key={iconKind} animate={settled.current && !reduce}>
            {iconKind === 'running' || iconKind === 'waiting' ? (
              <StepSpinner />
            ) : (
              <Icon
                name={iconKind === 'done' ? 'circle-check' : 'circle-pause'}
                size={STEP_HEAD.icon}
                color={
                  iconKind === 'done'
                    ? c.accentText
                    : iconKind === 'approval'
                      ? c.chkFg
                      : iconKind === 'stopped'
                        ? c.fg3
                        : c.chgFg
                }
                strokeWidth={STEP_HEAD.iconStroke}
              />
            )}
          </StepIconSwap>
        </View>
        <View
          accessibilityElementsHidden={textHasTime}
          importantForAccessibility={textHasTime ? 'no-hide-descendants' : 'auto'}
          style={{ flexShrink: 1, marginLeft: STEP_HEAD.iconGap }}
        >
          <Text
            variant="sectionLabel"
            tabular
            numberOfLines={1}
            style={{
              color: c.fg2,
              fontSize: STEP_HEAD.size,
              fontWeight: STEP_HEAD.weight,
              lineHeight: STEP_HEAD.leading,
            }}
          >
            {text}
          </Text>
        </View>
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[{ marginLeft: STEP_HEAD.chevronGap }, chevronStyle]}
        >
          <Icon
            name="chevron-down"
            size={STEP_HEAD.chevron}
            color={c.fg3}
            strokeWidth={STEP_HEAD.chevronStroke}
          />
        </Animated.View>
      </Pressable>
      {onStop ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="중지"
          hitSlop={STEP_HEAD.stop.hit}
          onPress={onStop}
          style={({ pressed }) => ({
            height: STEP_HEAD.stop.height,
            paddingHorizontal: STEP_HEAD.stop.padH,
            justifyContent: 'center',
            opacity: pressed ? STEP_HEAD.stop.pressedOpacity : 1,
          })}
        >
          <Text
            variant="sectionLabel"
            style={{
              color: c.accentText,
              fontSize: STEP_HEAD.stop.size,
              fontWeight: STEP_HEAD.stop.weight,
              lineHeight: STEP_HEAD.stop.leading,
            }}
          >
            중지
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
