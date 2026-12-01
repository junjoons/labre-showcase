import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Linking,
  Pressable,
  ScrollView,
  Settings,
  useWindowDimensions,
  View,
} from 'react-native';
import { BottomEdge } from '../../components/BottomEdge';
import { Glass, GlassChip } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Button, Notice, TAB_TITLE_VARIANT } from '../../components/display';
import { BottomSheet } from '../../components/input';
import { Screen } from '../../components/Screen';
import { RADIUS, SPACE, Text, useReduceMotion, useTheme } from '../../theme';
import { TAB_BAR_CLEARANCE } from '../nav/routes';
import { REC_CONSENT } from './recConsent';
import type { StartResult } from './recordingController';
import { clockOf, displayMs, formatTimer, type Manifest, type Recording } from './recordingModel';
import { useRecording } from './RecordingContext';
import {
  CONTROL_LABEL,
  controlsOf,
  headerLine,
  IDLE_HINT,
  interruptedLines,
  litBars,
  LONG_NOTICE,
  LOW_SPACE_NOTICE,
  pausedReason,
  recentRow,
  SCREEN_TITLE,
  startNotice,
  type Control,
  type Notice as NoticeData,
} from './recordingView';
import { StatusChip } from './recordingParts';
import { useRecordingRows } from './useRecordingRows';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

/** QA 빌드 전용: -qaRecordScene consent 면 대기 화면에서 녹음 동의 시트를 바로 연다(D-239). */
const qaConsentOpen = () =>
  process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaRecordScene') === 'consent';

// 녹음 탭(D-238). 모든 상태가 같은 뼈대: (위) 제목·상태 한 줄, (가운데) 주인공 하나, (아래, 탭 바 바로 위) 주 조작.
// 어느 칸에 무엇을 둘지는 recordingView.ts, 녹음 동작은 RecordingProvider(recordingController)가 쥔다.
// D-239 리퀴드 글래스: 아래 조작 묶음은 유리 받침 위에 떠 있고 최근 녹음 목록이 그 뒤로 스크롤되며 비친다.
// 상태·중요 표시 칩은 유리 칩. 읽는 면(최근 녹음 카드·끊김 카드·알림 줄)은 불투명 그대로.

/** 주 버튼 원 지름. 아래 구역 높이가 이것으로 정해져 상태가 바뀌어도 주 버튼 자리가 그대로다. */
const MAIN = 84;
const SIDE = 60;
const METER_BARS = 12;
/** 표시 칩은 최근 것만 이만큼. */
const MAX_CHIPS = 6;

export function RecordingScreen() {
  const { session } = useRecording();
  if (!session) return <RecordingIdle />;
  if (session.phase === 'interrupted') return <RecordingInterrupted rec={session} />;
  return <RecordingActive rec={session} />;
}

/** 공통 뼈대. centered면 주인공을 가운데 구역의 가운데(조금 위)에, 아니면 위쪽 1/3 근처에 둔다. */
function Shell({
  status,
  centered,
  compact,
  bottom,
  children,
}: {
  status: string;
  centered?: boolean;
  /** 조작이 주 버튼 하나뿐이면 유리 받침이 그 버튼만 감싼다(가운데). */
  compact?: boolean;
  bottom: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  // 아래 조작 묶음(유리 받침 + 탭 바 여유) 높이. 목록은 그 뒤로 지나가고 끝은 받침 위에서 멈춘다.
  const [dockH, setDockH] = useState(MAIN + 64 + TAB_BAR_CLEARANCE);
  return (
    <Screen bottom={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
        <Text variant={TAB_TITLE_VARIANT} accessibilityRole="header">
          {SCREEN_TITLE}
        </Text>
        <Text variant="subhead" plain style={{ color: colors.fg2, marginTop: 4 }}>
          {status}
        </Text>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: centered ? 16 : Math.round(height * 0.05),
          paddingBottom: dockH + (centered ? Math.round(height * 0.04) : 16),
          justifyContent: centered ? 'center' : 'flex-start',
          gap: 16,
        }}
      >
        {children}
      </ScrollView>
      <BottomEdge overlayHeight={dockH} />
      <View
        pointerEvents="box-none"
        onLayout={(e) => setDockH(Math.ceil(e.nativeEvent.layout.height))}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 16,
          paddingBottom: TAB_BAR_CLEARANCE + 4,
        }}
      >
        {/* 유리 받침 하나(유리 위에 유리 없음: 안의 원 버튼은 채운 원) */}
        <Glass
          style={{
            borderRadius: 36,
            paddingVertical: 12,
            paddingHorizontal: compact ? 28 : 8,
            alignSelf: compact ? 'center' : 'stretch',
          }}
        >
          {bottom}
        </Glass>
      </View>
    </Screen>
  );
}

/** 주 버튼(녹음·다시 녹음·끝)과 보조 원(일시정지·표시·끝내기). 아래에 이름. */
function RoundButton({ control, onPress }: { control: Control; onPress: () => void }) {
  const { colors } = useTheme();
  const main = control === 'record' || control === 'resume' || control === 'stop';
  const size = main ? MAIN : SIDE;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={CONTROL_LABEL[control]}
      onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      {/* 원 칸 높이는 늘 MAIN: 보조 원도 주 버튼 가운데 높이에 서고 아래 이름 줄이 나란하다 */}
      <View style={{ height: MAIN, justifyContent: 'center' }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            alignItems: 'center',
            justifyContent: 'center',
            ...(main
              ? { borderWidth: 4, borderColor: colors.fg3 }
              : { backgroundColor: colors.fill }),
          }}
        >
          <ControlGlyph control={control} />
        </View>
      </View>
      <Text
        variant="footnote"
        numberOfLines={2}
        style={{ marginTop: 8, color: colors.fg2, textAlign: 'center', maxWidth: 104 }}
      >
        {CONTROL_LABEL[control]}
      </Text>
    </Pressable>
  );
}

function ControlGlyph({ control }: { control: Control }) {
  const { colors } = useTheme();
  switch (control) {
    case 'record':
    case 'resume':
      return (
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.recFg }} />
      );
    case 'stop':
      return (
        <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.recFg }} />
      );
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
      return <Icon name="flag" size={24} color={colors.fg} />;
  }
}

/** 아래 구역: 원 버튼 셋(가운데가 주 버튼). 빈 칸도 자리를 차지해 주 버튼이 늘 가운데다. */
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
  if (!left && !right) return <RoundButton control={main} onPress={() => on(main)} />;
  const slot = (c: Control | null) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      {c ? <RoundButton control={c} onPress={() => on(c)} /> : null}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      {slot(left)}
      {slot(main)}
      {slot(right)}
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
    <View style={{ minHeight: MAIN + 28, justifyContent: 'flex-start' }}>
      <View style={{ minHeight: MAIN, justifyContent: 'center' }}>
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

function RecordingIdle() {
  const { colors } = useTheme();
  const { start, consent, agree, lowSpace, recent, resumeUpload, retryUpload } = useRecording();
  const [asking, setAsking] = useState(qaConsentOpen);
  const items = recent();
  const { rows, refresh } = useRecordingRows(
    items.map((m) => m.id),
    resumeUpload,
  );

  const begin = async () => {
    err.clear();
    err.set(await start());
  };
  const err = useStartNotice(() => void begin());
  const onRecord = () => (consent ? void begin() : setAsking(true));
  const has = items.length > 0;

  return (
    <>
      <Shell
        status={headerLine(null)}
        centered={!has}
        compact
        bottom={<RoundControls left={null} main="record" right={null} on={onRecord} />}
      >
        <View style={{ alignItems: 'center', paddingVertical: has ? 0 : 8 }}>
          <View
            style={{
              width: has ? 96 : 120,
              height: has ? 96 : 120,
              borderRadius: 60,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.recBg,
            }}
          >
            <Icon name="mic" size={has ? 40 : 50} color={colors.recFg} strokeWidth={2} />
          </View>
          <Text variant="body" style={{ color: colors.fg2, marginTop: 16, textAlign: 'center' }}>
            {IDLE_HINT}
          </Text>
        </View>
        {err.node}
        {lowSpace ? <Notice tone={LOW_SPACE_NOTICE.tone} text={LOW_SPACE_NOTICE.text} /> : null}
        {has ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Text variant="headline" accessibilityRole="header">
              최근 녹음
            </Text>
            {items.map((m) => (
              <RecentCard
                key={m.id}
                m={m}
                row={rows.get(m.id) ?? null}
                onRetry={(row) => void retryUpload(m.id, row).then(refresh)}
              />
            ))}
          </View>
        ) : null}
      </Shell>
      <BottomSheet
        visible={asking}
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

/** 최근 녹음 한 장. 누르면 정리 보기(S-10). 못 올린 것은 같은 카드 안 알림 줄에 [다시 올리기]. */
function RecentCard({
  m,
  row,
  onRetry,
}: {
  m: Manifest;
  row: Parameters<typeof recentRow>[1];
  onRetry: (row: Parameters<typeof recentRow>[1]) => void;
}) {
  const { colors } = useTheme();
  const r = recentRow(m, row);
  const st = r.status;
  const bad = st.tone === 'error' || st.tone === 'warn';
  const tint =
    st.tone === 'error' ? colors.destructive : st.tone === 'warn' ? colors.chkFg : colors.fg2;
  return (
    <View
      style={{ borderRadius: RADIUS.card, backgroundColor: colors.bubbleIn, overflow: 'hidden' }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${r.title}, ${r.meta}, ${st.text}`}
        accessibilityHint="정리 보기"
        onPress={() => router.push({ pathname: '/record-done', params: { id: m.id } })}
        style={({ pressed }) => ({
          paddingHorizontal: SPACE.l,
          paddingTop: 14,
          paddingBottom: st.canRetry ? 8 : 14,
          gap: 4,
          minHeight: 44,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
            {r.title}
          </Text>
          <Icon name="chevron-right" size={18} color={colors.fg3} />
        </View>
        <Text variant="meta" plain numberOfLines={1} style={{ color: colors.fg2 }}>
          {r.meta}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2 }}>
          {bad || st.tone === 'done' ? (
            <View style={{ paddingTop: 3 }}>
              <Icon name={bad ? 'alert' : 'check'} size={16} color={tint} />
            </View>
          ) : null}
          <Text variant="subhead" style={{ color: tint, flex: 1 }}>
            {st.text}
          </Text>
        </View>
      </Pressable>
      {st.canRetry ? (
        <View style={{ paddingHorizontal: SPACE.l, paddingBottom: 14 }}>
          <Button
            variant="secondary"
            layout="inline"
            title="다시 올리기"
            onPress={() => onRetry(row)}
          />
        </View>
      ) : null}
    </View>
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
  const { colors } = useTheme();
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
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: live ? colors.recFg : colors.fg3,
        opacity: v,
      }}
    />
  );
}

/** 소리 크기 막대. 녹음기 값이 없으면 그리지 않는다. */
function LevelMeter({ lit }: { lit: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 24 }}
    >
      {Array.from({ length: METER_BARS }, (_, i) => (
        <View
          key={i}
          style={{
            width: 6,
            height: 8 + Math.round((16 * Math.min(i, METER_BARS - 1 - i)) / (METER_BARS / 2)),
            borderRadius: 3,
            backgroundColor: i < lit ? colors.recFg : colors.fill,
          }}
        />
      ))}
    </View>
  );
}

function RecordingActive({ rec }: { rec: Recording }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const { togglePause, mark, end, elapsedMs, level, input, warned } = useRecording();
  const live = rec.phase === 'recording';
  const marks = rec.m.marks;
  const shown = marks.slice(-MAX_CHIPS);
  const lit = litBars(level, !live, METER_BARS);
  const reason = pausedReason(rec.phase);
  const c = controlsOf(rec.phase);
  const on = (k: Control) => {
    if (k === 'pause' || k === 'resume') togglePause();
    else if (k === 'mark') mark();
    else void end().then(goDone);
  };
  const stateText =
    rec.phase === 'recording' ? '녹음 중' : rec.phase === 'paused' ? '일시정지' : '녹음이 멈췄어요';

  return (
    <Shell
      status={headerLine(rec)}
      bottom={
        c.kind === 'round' ? (
          <RoundControls left={c.left} main={c.main} right={c.right} on={on} />
        ) : null
      }
    >
      <View style={{ alignItems: 'center' }}>
        <StatusChip
          label={stateText}
          tone={live ? 'rec' : rec.phase === 'system_paused' ? 'error' : 'idle'}
          dot={<RecDot live={live} reduceMotion={reduceMotion} />}
        />
        <Text
          variant="timer"
          accessibilityLabel={`녹음 시간 ${formatTimer(elapsedMs / 1000)}`}
          style={{ marginTop: 8, color: live ? colors.fg : colors.fg3 }}
        >
          {formatTimer(elapsedMs / 1000)}
        </Text>
        {lit !== null ? <LevelMeter lit={lit} /> : null}
        {input ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
            <Icon name="mic" size={14} color={colors.fg3} />
            <Text variant="footnote" numberOfLines={1} style={{ color: colors.fg3, flexShrink: 1 }}>
              {input}
            </Text>
          </View>
        ) : null}
        {reason ? (
          <Text variant="subhead" style={{ color: colors.fg2, marginTop: 14, textAlign: 'center' }}>
            {reason}
          </Text>
        ) : null}
      </View>

      {warned ? <Notice tone={LONG_NOTICE.tone} text={LONG_NOTICE.text} /> : null}

      <View style={{ alignItems: 'center', gap: 10, marginTop: 4 }}>
        {marks.length ? (
          <>
            <Text variant="footnote" style={{ color: colors.fg2 }}>
              {`중요 표시 ${marks.length}개`}
            </Text>
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}
            >
              {shown.map((k, i) => (
                <GlassChip key={`${k.wall_ts}-${i}`} style={{ paddingHorizontal: 12 }}>
                  <View
                    accessible
                    accessibilityLabel={`${clockOf(k.wall_ts)}에 표시, 녹음 ${formatTimer(displayMs(rec.m, k) / 1000)} 지점`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                  >
                    <Icon name="flag" size={14} color={colors.recFg} />
                    <Text variant="footnote" tabular>
                      {formatTimer(displayMs(rec.m, k) / 1000)}
                    </Text>
                  </View>
                </GlassChip>
              ))}
            </View>
          </>
        ) : (
          <Text variant="footnote" style={{ color: colors.fg3, textAlign: 'center' }}>
            중요한 순간에 표시를 누르면 정리할 때 먼저 봐요
          </Text>
        )}
      </View>
    </Shell>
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
