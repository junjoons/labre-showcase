import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Animated,
  Linking,
  Pressable,
  ScrollView,
  Settings,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import ReAnimated, {
  cancelAnimation,
  Easing as ReEasing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BottomEdge } from '../../components/BottomEdge';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Notice } from '../../components/display';
import { BottomSheet } from '../../components/input';
import { Screen } from '../../components/Screen';
import type { RecordingRow } from '../../data/recordings';
import { RADIUS, SPACE, Text, useReduceMotion, useTheme } from '../../theme';
import { TAB_BAR_CLEARANCE } from '../nav/routes';
import { CourseSheet } from './CourseSheet';
import { CourseTile } from './CourseTile';
import { TILE_SIZES } from './courseTokens';
import { REC_CONSENT } from './recConsent';
import type { StartResult } from './recordingController';
import { displayMs, type Manifest, type Recording } from './recordingModel';
import { useRecording } from './RecordingContext';
import { RecordingEmpty } from './RecordingEmpty';
import { RecordingHero } from './RecordingHero';
import { RecordingListRow } from './RecordingListRow';
import { EMPTY_MARK_HINT, markChips, stageFit, stageHeader } from './recordingStage';
import { DOCK, ROW, STAGE, TITLE } from './recordingTokens';
import {
  CONTROL_LABEL,
  controlsOf,
  headerLine,
  interruptedLines,
  LONG_NOTICE,
  LOW_SPACE_NOTICE,
  SCREEN_TITLE,
  startNotice,
  type Control,
  type Notice as NoticeData,
} from './recordingView';
import { StageTrack } from './StageTrack';
import { StageWave } from './StageWave';
import type { UploadProgress } from './upload';
import { useRecordingRows } from './useRecordingRows';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

/** QA 빌드 전용: -qaRecordScene consent 면 대기 화면에서 녹음 동의 시트를 바로 연다(D-239). */
const qaConsentOpen = () =>
  process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaRecordScene') === 'consent';

// 녹음 탭(D-560, 시안 B+). 뼈대: (위) 큰 제목(끊김 화면만 상태 줄 유지), (가운데) 주 영역, (아래, 탭 바 바로 위) 주 조작.
// 어느 칸에 무엇을 둘지는 recordingView.ts, 치수·색은 recordingTokens.ts, 녹음 동작은 RecordingProvider(recordingController)가 쥔다.
// round 조작은 유리 받침 없이 가운데 버튼 자체가 유리 링이고, 끊긴 녹음(pair)만 유리 받침을 유지한다.

const [MORPH_X1, MORPH_Y1, MORPH_X2, MORPH_Y2] = DOCK.morphBezier;
const MORPH_EASING = ReEasing.bezier(MORPH_X1, MORPH_Y1, MORPH_X2, MORPH_Y2);
const PRESS_MS = 150;
const CORE_HIGHLIGHT = {
  light: 'rgba(255,255,255,0.32)',
  dark: 'rgba(255,255,255,0.28)',
} as const;
const SIDE_PRESSED_OPACITY = 0.7;
const STAGE_DOCK_GAP = 34;
const GLOW_SCALE_MIN = 0.92;
const GLOW_SCALE_MAX = 1.04;
const GLOW_OPACITY_MIN = 0.7;
const GLOW_OPACITY_MAX = 1;
const GLOW_OPACITY_REDUCED = 0.85;
const COURSE_PICK_LABEL = '과목 고르기';
const CHIP_FLAG_GAP = 6;
const CHIP_FLAG_STROKE = 2;

export function RecordingScreen() {
  const { session } = useRecording();
  if (session?.phase === 'interrupted') return <RecordingInterrupted rec={session} />;
  return <RecordingMain session={session} />;
}

/** 공통 뼈대. centered면 주인공을 가운데 구역의 가운데(조금 위)에, 아니면 위쪽 1/3 근처에 둔다. */
function Shell({
  status,
  centered,
  stage,
  fullBleed,
  tray,
  scrollKey,
  bottom,
  children,
}: {
  /** 끊긴 녹음 화면만 제목 밑 상태 한 줄을 그린다. 대기·녹음 중은 그리지 않는다. */
  status?: string;
  centered?: boolean;
  /** 녹음 중·멈춤 검은 무대: 제목 아래에서 아래 조작 위까지 전체 자리를 쓰고, 스크롤은 무대 안에서만 한다. */
  stage?: boolean;
  /** 대기 화면(목록·빈 화면): 바깥 좌우 여백·간격 없이 각 부품이 시안 B+ 치수를 직접 쓴다. */
  fullBleed?: boolean;
  /** 끊긴 녹음의 pair 조작만 유리 받침을 둔다. round 조작은 받침을 두지 않는다. */
  tray?: boolean;
  scrollKey?: string;
  bottom: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // 아래 조작 묶음(+ 탭 바 여유) 높이. 목록은 그 뒤로 지나가고 끝은 조작 위에서 멈춘다.
  const [dockH, setDockH] = useState(
    DOCK.main + DOCK.labelGap + DOCK.label.leading * 2 + TAB_BAR_CLEARANCE + 4,
  );
  return (
    <Screen bottom={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
        <Text
          variant="largeTitle"
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={{
            fontSize: TITLE.size,
            lineHeight: TITLE.leading,
            fontWeight: TITLE.weight,
            letterSpacing: TITLE.size * TITLE.tracking,
          }}
        >
          {SCREEN_TITLE}
        </Text>
        {status ? (
          <Text variant="subhead" plain style={{ color: colors.fg2, marginTop: 4 }}>
            {status}
          </Text>
        ) : null}
      </View>
      {stage ? (
        <View
          style={{
            flex: 1,
            paddingHorizontal: STAGE.inset,
            paddingTop: STAGE.inset,
            paddingBottom: dockH + STAGE_DOCK_GAP,
          }}
        >
          {children}
        </View>
      ) : (
        <ScrollView
          key={scrollKey}
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={
            fullBleed
              ? {
                  flexGrow: 1,
                  paddingBottom: dockH + insets.bottom + (centered ? 0 : SPACE.l),
                }
              : {
                  flexGrow: 1,
                  paddingHorizontal: 20,
                  paddingTop: centered ? 16 : Math.round(height * 0.05),
                  paddingBottom: dockH + (centered ? Math.round(height * 0.04) : 16),
                  justifyContent: centered ? 'center' : 'flex-start',
                  gap: 16,
                }
          }
        >
          {children}
        </ScrollView>
      )}
      <BottomEdge overlayHeight={dockH} />
      <View
        pointerEvents="box-none"
        onLayout={(e) => setDockH(Math.ceil(e.nativeEvent.layout.height))}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: tray ? 16 : 0,
          paddingBottom: TAB_BAR_CLEARANCE + 4,
        }}
      >
        {tray ? (
          <Glass
            style={{
              borderRadius: 36,
              paddingVertical: 12,
              paddingHorizontal: 8,
              alignSelf: 'stretch',
            }}
          >
            {bottom}
          </Glass>
        ) : (
          bottom
        )}
      </View>
    </Screen>
  );
}

/** 아래 조작 버튼 이름: 가운데·옆 버튼 모두 같은 크기·색·줄 상한. */
function DockLabel({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="caption"
      numberOfLines={2}
      style={{
        marginTop: DOCK.labelGap,
        fontSize: DOCK.label.size,
        fontWeight: DOCK.label.weight,
        lineHeight: DOCK.label.leading,
        color: colors.fg2,
        textAlign: 'center',
        maxWidth: DOCK.slotWidth,
      }}
    >
      {text}
    </Text>
  );
}

/** 가운데 주 버튼(녹음 시작·수업 끝·다시 녹음): 유리 링 + 빨강 원/네모 모핑. */
function MainButton({ control, onPress }: { control: Control; onPress: () => void }) {
  const { scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const isStop = control === 'stop';
  const morph = useSharedValue(isStop ? 1 : 0);
  const scale = useSharedValue(1);
  const prevStop = useRef(isStop);

  useEffect(() => {
    if (prevStop.current === isStop) return;
    prevStop.current = isStop;
    const target = isStop ? 1 : 0;
    morph.value = reduceMotion
      ? target
      : withTiming(target, { duration: DOCK.morphMs, easing: MORPH_EASING });
  }, [isStop, reduceMotion, morph]);

  const setPressed = (down: boolean) => {
    const target = down ? DOCK.pressScale : 1;
    scale.value = reduceMotion ? target : withTiming(target, { duration: PRESS_MS });
  };

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const coreBoxStyle = useAnimatedStyle(() => {
    const size = DOCK.core + (DOCK.stopCore - DOCK.core) * morph.value;
    const radius = DOCK.core / 2 + (DOCK.stopRadius - DOCK.core / 2) * morph.value;
    return {
      width: size,
      height: size,
      borderRadius: radius,
    };
  });

  const coreInnerStyle = useAnimatedStyle(() => ({
    borderRadius: DOCK.core / 2 + (DOCK.stopRadius - DOCK.core / 2) * morph.value,
  }));

  const highlightStyle = useAnimatedStyle(() => ({
    borderRadius: DOCK.core / 2 + (DOCK.stopRadius - DOCK.core / 2) * morph.value + 1,
  }));

  const grad = DOCK.coreGradient[scheme];
  const gradId = `recCoreGrad-${scheme}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={CONTROL_LABEL[control]}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{ alignItems: 'center' }}
    >
      <ReAnimated.View style={ringStyle}>
        <Glass
          interactive
          style={{
            width: DOCK.main,
            height: DOCK.main,
            borderRadius: DOCK.main / 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ReAnimated.View
            pointerEvents="none"
            style={[
              {
                backgroundColor: grad[1],
                shadowColor: grad[1],
                shadowOffset: { width: 0, height: DOCK.coreShadow.offsetY },
                shadowRadius: DOCK.coreShadow.radius,
                shadowOpacity: scheme === 'dark' ? 0.45 : 0.35,
              },
              coreBoxStyle,
            ]}
          >
            <ReAnimated.View style={[{ flex: 1, overflow: 'hidden' }, coreInnerStyle]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={grad[0]} />
                    <Stop offset="1" stopColor={grad[1]} />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
              </Svg>
              <ReAnimated.View
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    left: -1,
                    right: -1,
                    bottom: -2,
                    borderWidth: 1,
                    borderColor: CORE_HIGHLIGHT[scheme],
                  },
                  highlightStyle,
                ]}
              />
            </ReAnimated.View>
          </ReAnimated.View>
        </Glass>
      </ReAnimated.View>
      <DockLabel text={CONTROL_LABEL[control]} />
    </Pressable>
  );
}

/** 옆 버튼(일시정지·끝내기·중요 표시): 채운 원 + 아이콘 + 아래 이름. */
function SideButton({ control, onPress }: { control: Control; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={CONTROL_LABEL[control]}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        opacity: pressed ? SIDE_PRESSED_OPACITY : 1,
      })}
    >
      {/* 원 칸 높이는 늘 가운데 버튼 지름: 옆 원이 세로 가운데에 서고 아래 글자 줄이 셋 모두 나란하다 */}
      <View style={{ height: DOCK.main, justifyContent: 'center' }}>
        <View
          style={{
            width: DOCK.side,
            height: DOCK.side,
            borderRadius: DOCK.side / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.fill,
          }}
        >
          <SideGlyph control={control} />
        </View>
      </View>
      <DockLabel text={CONTROL_LABEL[control]} />
    </Pressable>
  );
}

function SideGlyph({ control }: { control: Control }) {
  const { colors } = useTheme();
  switch (control) {
    case 'pause':
      return (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <View style={{ width: 6, height: 22, borderRadius: 2, backgroundColor: colors.fg }} />
          <View style={{ width: 6, height: 22, borderRadius: 2, backgroundColor: colors.fg }} />
        </View>
      );
    case 'end':
      return (
        <View style={{ width: 20, height: 20, borderRadius: 5, backgroundColor: colors.fg }} />
      );
    default:
      return <Icon name="flag" size={22} color={colors.fg} strokeWidth={2} />;
  }
}

/** 아래 구역: 원 버튼 셋(가운데가 주 버튼). 대기·녹음·멈춤 모두 같은 3칸 구조를 유지해 가운데 버튼이 제자리에서 모핑한다. */
function RoundControls({
  left,
  main,
  right,
  on,
}: {
  left: Control | null;
  main: Control;
  right: Control | null;
  on: (c: Control) => void;
}) {
  const slotStyle = {
    width: DOCK.slotWidth,
    flexShrink: 1,
    alignItems: 'center' as const,
  };
  return (
    <View
      pointerEvents="box-none"
      style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}
    >
      <View pointerEvents="box-none" style={slotStyle}>
        {left ? <SideButton control={left} onPress={() => on(left)} /> : null}
      </View>
      <View pointerEvents="box-none" style={slotStyle}>
        <MainButton control={main} onPress={() => on(main)} />
      </View>
      <View pointerEvents="box-none" style={slotStyle}>
        {right ? <SideButton control={right} onPress={() => on(right)} /> : null}
      </View>
    </View>
  );
}

/** 끊김의 아래 구역: 같은 너비 캡슐 둘. 세로 가운데를 주 버튼 원의 가운데에 맞춘다. */
function PairControls({
  primary,
  secondary,
  on,
}: {
  primary: Control;
  secondary: Control;
  on: (c: Control) => void;
}) {
  const { colors } = useTheme();
  const capsule = (c: Control, main: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={CONTROL_LABEL[c]}
      onPress={() => on(c)}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 56,
        borderRadius: 28,
        paddingHorizontal: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: main ? colors.recFg : colors.fill,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text
        variant="headline"
        numberOfLines={2}
        style={{ color: main ? colors.accentFg : colors.fg, textAlign: 'center' }}
      >
        {CONTROL_LABEL[c]}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ minHeight: DOCK.main + 28, justifyContent: 'flex-start' }}>
      <View style={{ minHeight: DOCK.main, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 8 }}>
          {capsule(primary, true)}
          {capsule(secondary, false)}
        </View>
      </View>
    </View>
  );
}

/** 상태 칸의 시작 실패 알림과 그 행동(설정 열기·다시 시도). */
function useStartNotice(retry: () => void) {
  const [notice, setNotice] = useState<NoticeData | null>(null);
  const node = notice ? (
    <Notice
      tone={notice.tone}
      text={notice.text}
      actionLabel={notice.action?.label}
      onAction={() => (notice.action?.kind === 'settings' ? void Linking.openSettings() : retry())}
    />
  ) : null;
  return { node, set: (r: StartResult) => setNotice(startNotice(r)), clear: () => setNotice(null) };
}

const goDone = (saved: { id: string; ms: number } | null) => {
  if (saved) router.push('/record-done');
};

/** 대기·녹음 중·멈춤 공통 껍데기: 가운데 버튼이 같은 자리에서 모핑하도록 Shell과 RoundControls를 유지한다. */
function RecordingMain({ session }: { session: Recording | null }) {
  const {
    start,
    consent,
    agree,
    lowSpace,
    recent,
    progress,
    resumeUpload,
    retryUpload,
    togglePause,
    mark,
    end,
  } = useRecording();
  const [asking, setAsking] = useState(qaConsentOpen);
  const begin = async () => {
    err.clear();
    err.set(await start());
  };
  const err = useStartNotice(() => void begin());
  const onRecord = () => (consent ? void begin() : setAsking(true));

  const items = session ? [] : recent();
  const has = !session && items.length > 0;
  const c = controlsOf(session ? session.phase : null);
  const on = (k: Control) => {
    if (k === 'record') onRecord();
    else if (k === 'pause' || k === 'resume') togglePause();
    else if (k === 'mark') mark();
    else void end().then(goDone);
  };

  return (
    <>
      <Shell
        centered={!session && !has}
        stage={session !== null}
        fullBleed={!session}
        scrollKey={session ? 'active' : 'idle'}
        bottom={
          c.kind === 'round' ? (
            <RoundControls left={c.left} main={c.main} right={c.right} on={on} />
          ) : null
        }
      >
        {session ? (
          <RecordingActive rec={session} />
        ) : (
          <RecordingIdleBody
            items={items}
            errNode={err.node}
            lowSpace={lowSpace}
            progress={progress}
            resumeUpload={resumeUpload}
            retryUpload={retryUpload}
          />
        )}
      </Shell>
      <BottomSheet
        visible={asking && !session}
        title={REC_CONSENT.title}
        action={{
          label: REC_CONSENT.agree,
          onPress: () => {
            agree();
            setAsking(false);
            void begin();
          },
        }}
        cancelLabel={REC_CONSENT.cancel}
        onCancel={() => setAsking(false)}
      >
        <ConsentLines />
      </BottomSheet>
    </>
  );
}

function RecordingIdleBody({
  items,
  errNode,
  lowSpace,
  progress,
  resumeUpload,
  retryUpload,
}: {
  items: Manifest[];
  errNode: ReactNode;
  lowSpace: boolean;
  progress: (id: string) => UploadProgress;
  resumeUpload: (id: string) => void;
  retryUpload: (id: string, row: RecordingRow | null) => Promise<void>;
}) {
  const { rows, refresh } = useRecordingRows(
    items.map((m) => m.id),
    resumeUpload,
  );
  const hero = items[0] ?? null;
  const rest = items.slice(1);
  const hasNotices = Boolean(errNode) || lowSpace;

  return (
    <>
      {hasNotices ? (
        <View style={{ paddingHorizontal: SPACE.screenX, paddingTop: SPACE.m, gap: SPACE.s }}>
          {errNode}
          {lowSpace ? <Notice tone={LOW_SPACE_NOTICE.tone} text={LOW_SPACE_NOTICE.text} /> : null}
        </View>
      ) : null}
      {hero ? (
        <>
          <RecordingHero
            manifest={hero}
            row={rows.get(hero.id) ?? null}
            progress={progress(hero.id)}
            onRetry={() => void retryUpload(hero.id, rows.get(hero.id) ?? null).then(refresh)}
          />
          {rest.length > 0 ? (
            <View style={{ marginTop: ROW.listTop }}>
              {rest.map((m, i) => {
                const row = rows.get(m.id) ?? null;
                return (
                  <RecordingListRow
                    key={m.id}
                    manifest={m}
                    row={row}
                    progress={progress(m.id)}
                    showSeparator={i > 0}
                    onRetry={() => void retryUpload(m.id, row).then(refresh)}
                  />
                );
              })}
            </View>
          ) : null}
        </>
      ) : (
        <RecordingEmpty />
      )}
    </>
  );
}

function RecordingInterrupted({ rec }: { rec: Recording }) {
  const { colors } = useTheme();
  const { continueRecovered, end } = useRecording();
  const resume = async () => {
    err.clear();
    err.set(await continueRecovered());
  };
  const err = useStartNotice(() => void resume());
  const l = interruptedLines(rec.m);
  const c = controlsOf('interrupted');
  return (
    <Shell
      status={headerLine(rec)}
      tray
      bottom={
        c.kind === 'pair' ? (
          <PairControls
            primary={c.primary}
            secondary={c.secondary}
            on={(k) => (k === 'continue' ? void resume() : void end().then(goDone))}
          />
        ) : null
      }
    >
      <View style={{ borderRadius: 22, backgroundColor: colors.bubbleIn, padding: 20, gap: 14 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.recBg,
          }}
        >
          <Icon name="alert" size={24} color={colors.recFg} />
        </View>
        <View accessible accessibilityRole="header" style={{ gap: 2 }}>
          <Text variant="title2">{l.title}</Text>
          <Text variant="title2" plain style={{ color: colors.fg2 }}>
            {l.saved}
          </Text>
        </View>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {l.body}
        </Text>
      </View>
      {err.node}
    </Shell>
  );
}

/** 녹음 중 빨간 점. 녹음 중이면 숨 쉬고(동작 줄이기면 멈춘 점), 멈춤이면 회색. */
function RecDot({ live, reduceMotion }: { live: boolean; reduceMotion: boolean }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!live || reduceMotion) {
      v.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 0.25, duration: 900, useNativeDriver: true }),
        Animated.timing(v, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [live, reduceMotion, v]);
  return (
    <Animated.View
      style={{
        width: STAGE.live.dot,
        height: STAGE.live.dot,
        borderRadius: STAGE.live.dot / 2,
        backgroundColor: live ? STAGE.live.color : STAGE.live.dotPausedColor,
        opacity: v,
      }}
    />
  );
}

/** 녹음 중에만 무대 위쪽에 깔리는 붉은 빛 한 장(RadialGradient). 동작 줄이기면 정지, 멈춤이면 끈다. */
function StageGlow({ live, reduceMotion }: { live: boolean; reduceMotion: boolean }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(GLOW_OPACITY_REDUCED);

  useEffect(() => {
    if (!live) {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      return;
    }
    if (reduceMotion) {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      scale.value = 1;
      opacity.value = GLOW_OPACITY_REDUCED;
      return;
    }
    scale.value = GLOW_SCALE_MIN;
    opacity.value = GLOW_OPACITY_MIN;
    const timing = {
      duration: STAGE.glow.breathMs / 2,
      easing: ReEasing.inOut(ReEasing.ease),
    };
    scale.value = withRepeat(withTiming(GLOW_SCALE_MAX, timing), -1, true);
    opacity.value = withRepeat(withTiming(GLOW_OPACITY_MAX, timing), -1, true);
    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [live, reduceMotion, scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!live) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: `${STAGE.glow.topPct}%`,
        left: 0,
        right: 0,
        alignItems: 'center',
      }}
    >
      <ReAnimated.View style={[{ width: STAGE.glow.w, height: STAGE.glow.h }, animStyle]}>
        <Svg width={STAGE.glow.w} height={STAGE.glow.h} accessibilityElementsHidden>
          <Defs>
            <RadialGradient id="stageGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={STAGE.glow.color} stopOpacity="1" />
              <Stop offset="70%" stopColor={STAGE.glow.color} stopOpacity="0" />
              <Stop offset="100%" stopColor={STAGE.glow.color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width={STAGE.glow.w} height={STAGE.glow.h} fill="url(#stageGlow)" />
        </Svg>
      </ReAnimated.View>
    </View>
  );
}

/** 녹음 중·멈춤 검은 무대(D-561, 확정 시안 B+). */
function RecordingActive({ rec }: { rec: Recording }) {
  const { scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const { elapsedMs, input, warned, liveCourse, setLiveCourse } = useRecording();
  const [courseOpen, setCourseOpen] = useState(false);

  const header = stageHeader(rec, elapsedMs, input);
  const marksMs = rec.m.marks.map((k) => displayMs(rec.m, k));
  // 무대가 낮은 작은 화면(iPhone SE)에서는 치수를 줄여 중요 표시 칩 줄이 잘리지 않게 한다.
  const [stageH, setStageH] = useState<number | null>(null);
  const fit = stageFit(stageH);
  const chips = markChips(rec, fit.chipsMax);
  const ink = STAGE.ink[scheme];
  const isLight = scheme === 'light';

  return (
    <>
      <View
        onLayout={(e) => setStageH(e.nativeEvent.layout.height)}
        style={{
          flex: 1,
          borderRadius: STAGE.radius,
          backgroundColor: ink,
          ...(isLight
            ? {
                shadowColor: STAGE.shadow.light.color,
                shadowOffset: { width: 0, height: STAGE.shadow.light.offsetY },
                shadowRadius: STAGE.shadow.light.radius,
                shadowOpacity: STAGE.shadow.light.opacity,
              }
            : null),
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: STAGE.radius,
            backgroundColor: ink,
            overflow: 'hidden',
          }}
        >
          <StageGlow live={header.live} reduceMotion={reduceMotion} />
          <ScrollView
            style={{ flex: 1 }}
            bounces={false}
            contentInsetAdjustmentBehavior="never"
            contentContainerStyle={{
              flexGrow: 1,
              paddingTop: STAGE.pad.top,
              paddingHorizontal: STAGE.pad.x,
              paddingBottom: STAGE.pad.bottom,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: STAGE.topRow.top,
                left: STAGE.topRow.left,
                right: STAGE.topRow.right,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: STAGE.courseChip.gap,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  liveCourse ? `과목 ${liveCourse}, 바꾸기` : '과목 고르지 않음, 바꾸기'
                }
                hitSlop={{ top: STAGE.courseChip.hitSlop, bottom: STAGE.courseChip.hitSlop }}
                onPress={() => setCourseOpen(true)}
                style={({ pressed }) => ({
                  minHeight: STAGE.courseChip.h,
                  paddingLeft: STAGE.courseChip.padL,
                  paddingRight: STAGE.courseChip.padR,
                  gap: STAGE.courseChip.gap,
                  borderRadius: RADIUS.capsule,
                  backgroundColor: STAGE.courseChip.bg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  flexShrink: 1,
                  opacity: pressed ? SIDE_PRESSED_OPACITY : 1,
                })}
              >
                <CourseTile course={liveCourse} size={TILE_SIZES.chip} onStage />
                <Text
                  variant="sectionLabel"
                  plain
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{
                    fontSize: STAGE.courseChip.size,
                    fontWeight: STAGE.courseChip.weight,
                    color: liveCourse ? STAGE.courseChip.color : STAGE.courseChip.noneColor,
                    maxWidth: STAGE.courseChip.nameMax,
                    flexShrink: 1,
                  }}
                >
                  {liveCourse ?? COURSE_PICK_LABEL}
                </Text>
                <Icon
                  name="chevron-down"
                  size={STAGE.courseChip.chev}
                  strokeWidth={STAGE.courseChip.chevStroke}
                  color={STAGE.courseChip.chevColor}
                />
              </Pressable>

              <View
                role="status"
                accessibilityLiveRegion="polite"
                accessible
                accessibilityLabel={header.liveLabel}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: STAGE.live.gap,
                  flexShrink: 0,
                }}
              >
                <RecDot live={header.live} reduceMotion={reduceMotion} />
                <Text
                  variant="sectionLabel"
                  plain
                  style={{
                    fontSize: STAGE.live.size,
                    fontWeight: STAGE.live.weight,
                    color: header.live ? STAGE.live.color : STAGE.live.pausedColor,
                  }}
                >
                  {header.liveLabel}
                </Text>
              </View>
            </View>

            {warned ? (
              <View style={{ width: '100%', marginBottom: STAGE.inset }}>
                <Notice tone={LONG_NOTICE.tone} text={LONG_NOTICE.text} />
              </View>
            ) : null}

            <Text
              variant="timer"
              tabular
              accessibilityLabel={`녹음 시간 ${header.timer}`}
              style={{
                fontSize: fit.timerSize,
                lineHeight: fit.timerLeading,
                fontWeight: STAGE.timer.weight,
                color: header.live ? STAGE.timer.color : STAGE.timer.pausedColor,
              }}
            >
              {header.timer}
            </Text>

            {header.sub ? (
              <Text
                variant="footnote"
                plain
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  marginTop: STAGE.sub.marginTop,
                  fontSize: STAGE.sub.size,
                  lineHeight: STAGE.sub.leading,
                  color: STAGE.sub.color,
                  textAlign: 'center',
                }}
              >
                {header.sub}
              </Text>
            ) : null}

            {header.reason ? (
              <Text
                variant="meta"
                style={{
                  marginTop: STAGE.reason.marginTop,
                  fontSize: STAGE.reason.size,
                  lineHeight: STAGE.reason.leading,
                  color: STAGE.reason.color,
                  textAlign: 'center',
                }}
              >
                {header.reason}
              </Text>
            ) : null}

            <StageWave
              live={header.live}
              marksMs={marksMs}
              elapsedMs={elapsedMs}
              height={fit.waveH}
              marginTop={fit.waveMarginTop}
            />

            <StageTrack rec={rec} elapsedMs={elapsedMs} marginTop={fit.trackMarginTop} />

            {chips.length > 0 ? (
              <View
                style={{
                  marginTop: fit.chipsMarginTop,
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: STAGE.chips.gap,
                }}
              >
                {chips.map((chip, i) => (
                  <View
                    key={`${chip.text}-${i}`}
                    accessible
                    accessibilityLabel={chip.label}
                    style={{
                      minHeight: STAGE.chips.h,
                      paddingHorizontal: STAGE.chips.padX,
                      borderRadius: RADIUS.capsule,
                      backgroundColor: STAGE.chips.bg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: CHIP_FLAG_GAP,
                    }}
                  >
                    <Icon
                      name="flag"
                      size={STAGE.chips.flag}
                      strokeWidth={CHIP_FLAG_STROKE}
                      color={STAGE.chips.flagColor}
                    />
                    <Text
                      variant="footnote"
                      tabular
                      style={{
                        fontSize: STAGE.chips.size,
                        color: STAGE.chips.color,
                      }}
                    >
                      {chip.text}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text
                variant="meta"
                style={{
                  marginTop: STAGE.hint.marginTop,
                  fontSize: STAGE.hint.size,
                  lineHeight: STAGE.hint.leading,
                  color: STAGE.hint.color,
                  textAlign: 'center',
                }}
              >
                {EMPTY_MARK_HINT}
              </Text>
            )}
          </ScrollView>

          {!isLight ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: STAGE.radius,
                  borderWidth: STAGE.shadow.darkBorder.width,
                  borderColor: STAGE.shadow.darkBorder.color,
                },
              ]}
            />
          ) : null}
        </View>
      </View>

      <CourseSheet
        visible={courseOpen}
        selected={liveCourse}
        onPick={setLiveCourse}
        onClose={() => setCourseOpen(false)}
      />
    </>
  );
}

/** 녹음 동의 시트 본문: 문구(REC_CONSENT, 주인 승인 대기라 글자 그대로)를 번호 표시와 넉넉한 줄 간격으로. 큰 글자에서는 스크롤. */
function ConsentLines() {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  return (
    <ScrollView style={{ maxHeight: Math.max(160, height - 360) }} bounces={false}>
      <View style={{ gap: 14 }}>
        {REC_CONSENT.lines.map((l, i) => (
          <View key={l} style={{ flexDirection: 'row', gap: 12 }}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                marginTop: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.fill,
              }}
            >
              <Text
                variant="footnote"
                allowFontScaling={false}
                style={{ color: colors.fg2, fontWeight: '700' }}
              >
                {String(i + 1)}
              </Text>
            </View>
            <Text variant="statusLine" style={{ flex: 1, color: colors.fg }}>
              {l}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
