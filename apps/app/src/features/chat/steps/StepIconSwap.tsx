import { useEffect, type ReactNode } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { stepEasing } from './stepsEasing';
import { STEP_MOTION } from './stepTokens';

const SWAP = STEP_MOTION.iconSwap;

/** 아이콘이 바뀔 때(고리 → 체크·엑스·쉼표): 크기 .7→1, 투명도 0→1. 바뀐 아이콘마다 key를 달아 새로 마운트시킨다. */
export function StepIconSwap({ animate, children }: { animate: boolean; children: ReactNode }) {
  const p = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate)
      p.value = withTiming(1, { duration: SWAP.durationMs, easing: stepEasing(SWAP.curve) });
  }, [animate, p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ scale: SWAP.fromScale + (1 - SWAP.fromScale) * p.value }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
