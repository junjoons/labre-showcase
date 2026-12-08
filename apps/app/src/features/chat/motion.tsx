import { createContext, useContext, useRef, type ReactNode } from 'react';
import Animated, { FadeIn, FadeInUp, FadeOut, LinearTransition } from 'react-native-reanimated';
import { entryKind, type EntryKind } from './chatMotion';
import { stepEasing } from './steps/stepsEasing';
import { STEP_MOTION } from './steps/stepTokens';

// 대화 목록의 등장·퇴장·이동은 모두 react-native-reanimated의 entering/exiting/layout 하나로 통일한다.
// 목록은 뒤집힌(inverted) FlatList라 칸 안의 y축도 뒤집혀 있다. 그래서 위에서 내려오는 FadeInUp이 화면에서는 아래에서 올라온다.

/** 동작 줄이기: 스프링·이동·확대·스크롤 애니메이션을 끄고 제자리 크로스페이드만 한다 */
export const ReduceMotionContext = createContext(false);

/** 보낸 말풍선: 아래에서 짧은 스프링으로 */
export const SEND_IN = FadeInUp.delay(40).springify().damping(22).stiffness(260).mass(0.9);
/** 받은 말풍선·입력 중·카드: 같은 방향의 짧은 페이드 */
export const ROW_IN = FadeInUp.delay(240).duration(220);
/** '라브레가 한 일' 접힘 줄이 처음 나올 때: ROW_IN 대신 이것 하나만(두 번 움직이지 않음). 값은 STEP_MOTION.enter */
export const STEPS_IN = FadeInUp.delay(STEP_MOTION.enter.delayMs)
  .duration(STEP_MOTION.enter.durationMs)
  .easing(stepEasing(STEP_MOTION.enter.curve))
  .withInitialValues({ opacity: 0, transform: [{ translateY: -STEP_MOTION.enter.rise }] });
/** 같은 칸에서 내용이 바뀔 때(입력 중 → 답, 카드 → 결과) */
export const SWAP_IN = FadeIn.duration(180);
export const ROW_OUT = FadeOut.duration(140);
/** 다른 행이 밀리고 높이가 바뀔 때 */
export const LIST_LAYOUT = LinearTransition.springify().damping(34).stiffness(420);

/** 동작 줄이기: 같은 자리에서 짧게 페이드(이동·확대 없음) */
export const CROSS_IN = FadeIn.duration(160);
export const CROSS_OUT = FadeOut.duration(120);

const ENTERING: Record<EntryKind, typeof SEND_IN | typeof SWAP_IN | undefined> = {
  send: SEND_IN,
  row: ROW_IN,
  steps: STEPS_IN,
  swap: SWAP_IN,
  fade: CROSS_IN,
  none: undefined,
};

/** 마운트 직후 이 시간 안의 렌더는 처음 그리는 것이라 애니메이션하지 않는다 */
const SETTLE_MS = 300;

/** 이 컴포넌트가 마운트된 지 얼마나 됐는지. 처음 그릴 때 등장 애니메이션을 건너뛸 때 쓴다. */
export function useSettled(): boolean {
  const born = useRef(Date.now());
  return Date.now() - born.current > SETTLE_MS;
}

/**
 * 대화 한 행의 등장·퇴장. fresh면 방금 들어온 행이라 등장 애니메이션을 하고,
 * 칸은 그대로인데 내용 종류만 바뀌면(입력 중 → 답) 새 내용이 부드럽게 나타난다. 처음 읽어 온 행은 그냥 그린다.
 */
export function MotionRow({
  kind,
  fresh,
  children,
}: {
  kind: string;
  fresh: boolean;
  children: ReactNode;
}) {
  const reduce = useContext(ReduceMotionContext);
  const settled = useSettled();
  const entering = ENTERING[entryKind({ kind, fresh, settled, reduce })];
  return (
    <Animated.View key={kind} entering={entering} exiting={reduce ? CROSS_OUT : ROW_OUT}>
      {children}
    </Animated.View>
  );
}
