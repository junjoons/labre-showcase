import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '../../../theme';
import { StepLine, type StepLineValue } from './StepLine';
import { StepsHead } from './StepsHead';
import { stepsHeadText, type StepLine as StepLineModel, type StepsView } from './stepsModel';
import { StepsNowContext } from './stepsClock';
import { stepEasing } from './stepsEasing';
import { stepHeadLook, stepLineLook, stepsTicking } from './stepsFoldModel';
import { completeFoldDelayMs, foldPlan, newLineKeys, tickDelayMs } from './stepsMotion';
import { STEP_FOLD, STEP_MOTION } from './stepTokens';

export interface StepsFoldProps {
  view: StepsView;
  /** 학생이 머리 줄을 눌러 정한 값. 안 눌렀으면 null(자동 규칙이 정한다). */
  userOpen: boolean | null;
  /** 머리 줄을 눌렀을 때: 바꿀 열림 값. */
  onToggle: (open: boolean) => void;
  /** 처음 그릴 때의 시각. 진행·기다림이면 이 뒤로는 5초 간격으로 스스로 갱신한다. */
  nowMs: number;
  /** 있을 때만 오른쪽 끝 '중지'가 나온다. */
  onStop?: () => void;
  /** 있을 때만 그 key의 줄 오른쪽 열에 글자 버튼 '보기'가 나온다(D-549). */
  openLiveLineKey?: string | null;
  /** '보기' 버튼을 눌렀을 때(openLiveLineKey와 함께 쓴다). */
  onOpenLive?: () => void;
}

function lineValue(
  line: StepLineModel,
  openLiveLineKey?: string | null,
  onOpenLive?: () => void,
): StepLineValue {
  const look = stepLineLook(line);
  const action =
    onOpenLive && openLiveLineKey === line.key
      ? ({ kind: 'action', label: '보기', onPress: onOpenLive } as const)
      : null;
  return {
    icon: look.icon === 'spinner' ? 'spinner' : line.icon === 'spinner' ? 'list-checks' : line.icon,
    look: look.look,
    running: look.bold,
    label: line.labelText,
    sub: line.subText ?? null,
    right:
      action ??
      (look.right === 'tag' && line.tag
        ? { kind: 'tag', tag: line.tag }
        : look.right === 'text' && line.right
          ? { kind: 'text', text: line.right }
          : null),
    a11y: line.a11y,
  };
}

/**
 * 줄 목록의 펼침·접음. 높이를 0과 잰 높이 사이에서 움직이고, 접을 때 내용은 먼저 투명해진다.
 * 잰 높이가 없는 첫 그림은 접힘이면 높이 0, 펼침이면 내용 높이 그대로 그린다. 동작 줄이기면 바로 바뀐다.
 */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [measured, setMeasured] = useState(false);
  const full = useSharedValue(0);
  const progress = useSharedValue(open ? 1 : 0);
  const fade = useSharedValue(open ? 1 : 0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      progress.value = open ? 1 : 0;
      fade.value = open ? 1 : 0;
      return;
    }
    const { expand, finish } = STEP_MOTION;
    progress.value = withTiming(open ? 1 : 0, {
      duration: open ? expand.durationMs : finish.collapseMs,
      easing: stepEasing(open ? expand.curve : finish.collapseCurve),
    });
    fade.value = withTiming(open ? 1 : 0, {
      duration: open ? expand.durationMs : finish.fadeMs,
      easing: stepEasing(open ? expand.curve : 'ease-out'),
    });
  }, [open, reduce, progress, fade]);
  const style = useAnimatedStyle(() => ({
    height: progress.value * full.value,
    opacity: fade.value,
  }));

  return (
    <Animated.View
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      accessibilityLiveRegion="polite"
      style={
        measured
          ? [{ overflow: 'hidden' }, style]
          : { height: open ? undefined : 0, overflow: 'hidden' }
      }
    >
      <View
        onLayout={(e) => {
          full.value = e.nativeEvent.layout.height;
          if (!measured) setMeasured(true);
        }}
        style={measured ? { position: 'absolute', left: 0, right: 0, top: 0 } : undefined}
      >
        {children}
      </View>
    </Animated.View>
  );
}

/**
 * '라브레가 한 일' 접힘 줄(D-546, 안 A): 머리 줄 + 줄 목록. 움직임(D-547)의 판단은 stepsMotion이 하고
 * 여기는 그 결과대로 그린다: 새 줄만 이음선과 함께 놓이고, 끝나면 체크 뒤 저절로 접히고, 학생이 누른 값이 늘 이긴다.
 */
export function StepsFold({
  view,
  userOpen,
  onToggle,
  nowMs,
  onStop,
  openLiveLineKey,
  onOpenLive,
}: StepsFoldProps) {
  const fixedNow = useContext(StepsNowContext);
  const tickDelay = tickDelayMs(view.status);
  const ticking = fixedNow === null && tickDelay !== null;
  const [tickMs, setTickMs] = useState(nowMs);
  useEffect(() => {
    if (!ticking || tickDelay === null) return;
    setTickMs(Date.now());
    const id = setInterval(() => setTickMs(Date.now()), tickDelay);
    return () => clearInterval(id);
  }, [ticking, tickDelay]);
  const now = fixedNow ?? (ticking ? tickMs : nowMs);
  const head = stepHeadLook(view);

  // 열림: 학생이 누른 값이 이기고, 아니면 자동 값(처음은 defaultOpen). 상태가 바뀔 때마다 foldPlan이 자동 값을 정한다.
  const [autoOpen, setAutoOpen] = useState(view.defaultOpen);
  const open = userOpen ?? autoOpen;
  const seenStatus = useRef<StepsView['status'] | null>(null);
  useEffect(() => {
    const plan = foldPlan({
      prevStatus: seenStatus.current,
      nextStatus: view.status,
      userOpen,
      wasSeen: seenStatus.current !== null,
    });
    seenStatus.current = view.status;
    if (plan.animate === 'complete') {
      const id = setTimeout(() => setAutoOpen(plan.open), completeFoldDelayMs());
      return () => clearTimeout(id);
    }
    setAutoOpen(plan.open);
  }, [view.status, userOpen]);

  // 새로 생긴 줄만 움직인다. 처음 그리는 행은 이미 있는 줄을 움직이지 않는다.
  const keys = view.lines.map((l) => l.key);
  const prevKeys = useRef<string[] | null>(null);
  const fresh = new Set(newLineKeys(prevKeys.current, keys));
  useEffect(() => {
    prevKeys.current = keys;
  });

  return (
    <View
      style={{
        marginTop: -STEP_FOLD.topPull,
        marginLeft: -STEP_FOLD.left,
        marginBottom: STEP_FOLD.bottomGap,
      }}
    >
      <StepsHead
        iconKind={head.iconKind}
        text={stepsHeadText(view, now)}
        a11yText={view.a11yHead}
        textHasTime={stepsTicking(view)}
        open={open}
        onToggle={() => onToggle(!open)}
        onStop={onStop}
      />
      <Collapse open={open}>
        {view.lines.map((line, i) => (
          <StepLine
            key={line.key}
            line={lineValue(line, openLiveLineKey, onOpenLive)}
            first={i === 0}
            enter={fresh.has(line.key)}
          />
        ))}
      </Collapse>
    </View>
  );
}
