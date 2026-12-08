import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useReduceMotion, useTheme } from '../../../theme';
import { STEP_COLORS, STEP_SPINNER } from './stepTokens';

/** 도는 고리(안 A). 동작 줄이기면 1.8초에 한 바퀴로 느리게 돈다. 값은 STEP_SPINNER. */
export function StepSpinner() {
  const { scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const c = STEP_COLORS[scheme];
  const turn = useRef(new Animated.Value(0)).current;
  const duration = reduceMotion ? STEP_SPINNER.reduceMotionMs : STEP_SPINNER.durationMs;
  useEffect(() => {
    turn.setValue(0);
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, turn]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: STEP_SPINNER.size,
        height: STEP_SPINNER.size,
        borderRadius: STEP_SPINNER.size / 2,
        borderWidth: STEP_SPINNER.border,
        borderColor: c.fill,
        borderTopColor: c.accentText,
        transform: [
          { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    />
  );
}
