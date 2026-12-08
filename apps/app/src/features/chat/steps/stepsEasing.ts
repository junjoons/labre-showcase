// D-547 STEP_MOTION의 곡선 값(네 수 또는 'ease-out')을 reanimated 곡선으로 바꾼다. 값은 stepTokens에서만 온다.
import { Easing } from 'react-native-reanimated';

type Curve = readonly [number, number, number, number];

/** CSS의 ease-out. */
const EASE_OUT: Curve = [0, 0, 0.58, 1];

export function stepEasing(curve: Curve | 'ease-out') {
  const c = curve === 'ease-out' ? EASE_OUT : curve;
  return Easing.bezier(c[0], c[1], c[2], c[3]);
}
