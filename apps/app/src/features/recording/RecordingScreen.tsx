import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { Button, StatusTag } from '../../components/display';
import { BottomSheet } from '../../components/input';
import { Text, useReduceMotion, useTheme } from '../../theme';
import { REC_CONSENT } from './recConsent';
import type { StartResult } from './recordingController';
import {
  barRatio,
  clockOf,
  displayMs,
  formatLength,
  formatTimer,
  interruptedText,
  phaseText,
  type Recording,
} from './recordingModel';
import { useRecording } from './RecordingContext';
import { statusLine } from './recordingStatus';
import { useRecordingRows } from './useRecordingRows';
import { Screen } from '../../components/Screen';

const BARS = 5;
const PURPOSE = '수업이 끝나면 받아써서 요약과 교수님이 말한 일정을 정리해 드려요.';

const startError = (r: StartResult): string | null =>
  r === 'denied'
    ? '마이크를 쓸 수 없어요. 설정 › Labre › 마이크를 켜 주세요.'
    : r === 'error'
      ? '녹음을 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요.'
      : r === 'background'
        ? '앱이 화면에 떠 있을 때 시작할 수 있어요.'
        : null;

function LevelBars({
  paused,
  reduceMotion,
  level,
}: {
  paused: boolean;
  reduceMotion: boolean;
  level: number | null;
}) {
  const { colors } = useTheme();
  const values = useRef(Array.from({ length: BARS }, () => new Animated.Value(0.5))).current;
  const fixed = barRatio({ paused, reduceMotion, metering: level });

  useEffect(() => {
    if (fixed !== null) {
      // 녹음기 레벨이 있으면 가운데가 높은 모양으로 그 값을 보인다.
      values.forEach((v, i) => v.setValue(paused ? fixed : fixed * [0.7, 0.9, 1, 0.85, 0.65][i]!));
      return;
    }
    const loops = values.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 450, delay: i * 60, useNativeDriver: false }),
          Animated.timing(v, { toValue: 0.2, duration: 450, useNativeDriver: false }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [fixed, paused, values]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 48, gap: 6 }}>
      {values.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            width: 6,
            borderRadius: 3,
            backgroundColor: colors.recFg,
            height: v.interpolate({ inputRange: [0, 1], outputRange: [6, 48] }),
          }}
        />
      ))}
    </View>
  );
}

// 녹음 탭: 녹음 전에는 대기 화면, 시작하면 녹음 중 화면, 지난 녹음이 끊겼으면 이어서/끝내기. 상태는 RecordingProvider가 쥔다.
export function RecordingScreen() {
  const { session } = useRecording();
  if (!session) return <RecordingIdle />;
  if (session.phase === 'interrupted') return <RecordingInterrupted rec={session} />;
  return <RecordingActive rec={session} />;
}

function RecordingIdle() {
  const { colors } = useTheme();
  const { start, consent, agree, lowSpace, lastSaved } = useRecording();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const begin = async () => {
    setError(null);
    setError(startError(await start()));
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 96,
        }}
      >
        <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
          강의 녹음
        </Text>
        <Text variant="body" style={{ color: colors.fg2, marginTop: 8 }}>
          {PURPOSE}
        </Text>
        {lastSaved ? (
          <Text variant="subhead" style={{ color: colors.fg2, marginTop: 12 }}>
            {`지난 녹음을 저장했어요 · ${formatLength(lastSaved.ms)}`}
          </Text>
        ) : null}
        {lowSpace ? (
          <Text variant="subhead" style={{ color: colors.destructive, marginTop: 12 }}>
            저장 공간이 1GB보다 적어요. 긴 수업은 녹음이 중간에 멈출 수 있어요.
          </Text>
        ) : null}
        {error ? (
          <Text variant="subhead" style={{ color: colors.destructive, marginTop: 12 }}>
            {error}
          </Text>
        ) : null}
        <View style={{ marginTop: 28, alignSelf: 'flex-start' }}>
          <Button
            title="녹음 시작"
            onPress={() => (consent ? void begin() : setAsking(true))}
            large
          />
        </View>
        <RecentRecordings />
      </ScrollView>
      <BottomSheet
        visible={asking}
        title={REC_CONSENT.title}
        actionLabel={REC_CONSENT.agree}
        onAction={() => {
          agree();
          setAsking(false);
          void begin();
        }}
      >
        <View style={{ gap: 8, marginBottom: 12 }}>
          {REC_CONSENT.lines.map((l) => (
            <Text key={l} variant="body">
              {`· ${l}`}
            </Text>
          ))}
        </View>
        <Button variant="secondary" title={REC_CONSENT.cancel} onPress={() => setAsking(false)} />
      </BottomSheet>
    </Screen>
  );
}

/** 녹음 탭 대기 화면의 최근 녹음 3개(과목, 날짜, 상태). 못 올린 것은 [다시 올리기]. 누르면 S-10. */
function RecentRecordings() {
  const { colors } = useTheme();
  const { recent, resumeUpload, retryUpload } = useRecording();
  const items = recent();
  const { rows, refresh } = useRecordingRows(
    items.map((m) => m.id),
    resumeUpload,
  );
  if (items.length === 0) return null;
  return (
    <View style={{ marginTop: 32, gap: 8 }}>
      <Text variant="headline" style={{ fontWeight: '600' }}>
        최근 녹음
      </Text>
      {items.map((m) => {
        const row = rows.get(m.id) ?? null;
        const st = statusLine(m.upload, row);
        const d = new Date(m.started_at);
        return (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/record-done', params: { id: m.id } })}
            style={{
              borderRadius: 16,
              backgroundColor: colors.grouped,
              padding: 12,
              gap: 4,
              minHeight: 44,
            }}
          >
            <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
              {`${m.upload?.course ?? row?.courseName ?? '과목 없음'} · ${d.getMonth() + 1}/${d.getDate()} ${clockOf(m.started_at)}`}
            </Text>
            <Text
              variant="subhead"
              style={{ color: st.tone === 'error' ? colors.destructive : colors.fg2 }}
            >
              {st.text}
            </Text>
            {st.canRetry ? (
              <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                <Button
                  variant="secondary"
                  title="다시 올리기"
                  onPress={() => void retryUpload(m.id, row).then(refresh)}
                />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function RecordingInterrupted({ rec }: { rec: Recording }) {
  const { colors } = useTheme();
  const { continueRecovered, end } = useRecording();
  const [error, setError] = useState<string | null>(null);
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 16, paddingBottom: 96 }}>
        <Text variant="subhead" style={{ color: colors.recFg }}>
          수업 녹음
        </Text>
        <Text
          variant="title2"
          style={{ fontWeight: '700', marginTop: 6 }}
          accessibilityRole="header"
        >
          {interruptedText(rec.m)}
        </Text>
        <Text variant="body" style={{ color: colors.fg2, marginTop: 8 }}>
          이어서 녹음하면 같은 수업에 새 조각으로 붙어요.
        </Text>
        {error ? (
          <Text variant="subhead" style={{ color: colors.destructive, marginTop: 12 }}>
            {error}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
          <Button
            title="이어서 녹음"
            onPress={() => void continueRecovered().then((r) => setError(startError(r)))}
          />
          <Button
            variant="secondary"
            title="끝내기"
            onPress={() =>
              void end().then((saved) => {
                if (saved) router.push('/record-done');
              })
            }
          />
        </View>
      </View>
    </Screen>
  );
}

function RecordingActive({ rec }: { rec: Recording }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const { togglePause, mark, end, elapsedMs, level, input, warned } = useRecording();
  const paused = rec.phase !== 'recording';
  const marks = rec.m.marks;

  const btn = {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 14,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.fill,
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        <Text variant="subhead" style={{ color: colors.recFg, marginTop: 16 }}>
          수업 녹음
        </Text>
        <Text variant="largeTitle" style={{ fontWeight: '700', marginTop: 4 }}>
          {`오늘 ${clockOf(rec.m.started_at)} 시작`}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
          {phaseText(rec.phase)}
        </Text>

        {rec.phase === 'system_paused' ? (
          <View
            style={{
              marginTop: 12,
              borderRadius: 18,
              backgroundColor: colors.destructiveSoft,
              padding: 14,
              gap: 10,
            }}
          >
            <Text variant="bodyStrong" style={{ color: colors.destructive, fontWeight: '600' }}>
              녹음이 멈췄어요
            </Text>
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              전화나 다른 앱 소리 때문에 멈췄을 수 있어요. 멈춘 동안은 녹음되지 않아요.
            </Text>
            <View style={{ alignSelf: 'flex-start' }}>
              <Button title="다시 녹음" onPress={togglePause} />
            </View>
          </View>
        ) : null}

        {warned ? (
          <Text variant="subhead" style={{ color: colors.destructive, marginTop: 12 }}>
            3시간 30분이 지났어요. 3시간 55분이 되면 자동으로 끝내고 저장해요.
          </Text>
        ) : null}

        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text variant="timer">{formatTimer(elapsedMs / 1000)}</Text>
          <View style={{ marginTop: 12 }}>
            <LevelBars paused={paused} reduceMotion={reduceMotion} level={level} />
          </View>
        </View>

        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 20 }}>
          {PURPOSE}
        </Text>
        {input ? (
          <Text variant="footnote" style={{ color: colors.fg3, marginTop: 6 }}>
            {`입력: ${input}`}
          </Text>
        ) : null}

        <View
          style={{ marginTop: 16, borderRadius: 18, backgroundColor: colors.grouped, padding: 14 }}
        >
          <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
            {`표시한 순간 ${marks.length}개`}
          </Text>
          <View style={{ marginTop: marks.length ? 10 : 0, gap: 8 }}>
            {marks.map((k, i) => (
              <View
                key={`${k.wall_ts}-${i}`}
                style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
              >
                <StatusTag tone="fill">표시</StatusTag>
                <Text variant="body">{`${clockOf(k.wall_ts)} · 녹음 ${formatTimer(displayMs(rec.m, k) / 1000)} 지점`}</Text>
              </View>
            ))}
          </View>
          {marks.length === 0 ? (
            <Text variant="subhead" style={{ color: colors.fg2, marginTop: 6 }}>
              중요한 순간에 방금 표시를 누르면 정리할 때 먼저 봐요.
            </Text>
          ) : null}
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
            marginTop: 28,
          }}
        >
          <Pressable accessibilityRole="button" onPress={togglePause} style={btn}>
            <Text variant="headline" style={{ fontWeight: '600' }}>
              {paused ? '이어서 녹음' : '일시정지'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              void end().then((saved) => {
                if (saved) router.push('/record-done');
              })
            }
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.recFg,
            }}
          >
            <Text variant="headline" style={{ fontWeight: '700', color: colors.accentFg }}>
              수업 끝
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={mark} style={btn}>
            <Text variant="headline" style={{ fontWeight: '600' }}>
              방금 표시
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
