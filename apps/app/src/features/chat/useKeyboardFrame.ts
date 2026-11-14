import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useReduceMotion } from '../../theme';
import { keyboardWrites } from './composerLogic';

export interface KeyboardFrame {
  /** 키보드가 가린 높이(pt). UI 스레드에서 키보드와 같은 프레임으로 갱신된다 */
  height: SharedValue<number>;
}

/**
 * 대화 화면의 움직임(목록·입력창 묶음 위치)이 읽는 키보드 값 하나.
 * react-native-keyboard-controller가 네이티브 키보드 애니메이션의 프레임마다 값을 준다.
 * 동작 줄이기면 시작 때 최종값을 한 번만 써서 애니메이션 없이 바로 최종 위치다.
 */
export function useKeyboardFrame(): KeyboardFrame {
  const reduceMotion = useReduceMotion();
  const height = useSharedValue(0);
  useKeyboardHandler(
    {
      onStart: (e) => {
        'worklet';
        if (!keyboardWrites('start', reduceMotion)) return;
        height.value = e.height;
      },
      onMove: (e) => {
        'worklet';
        if (!keyboardWrites('move', reduceMotion)) return;
        height.value = e.height;
      },
      onEnd: (e) => {
        'worklet';
        height.value = e.height;
      },
    },
    [reduceMotion],
  );
  return { height };
}
