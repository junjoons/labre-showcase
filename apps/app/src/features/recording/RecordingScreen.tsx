import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { Button, StatusTag } from '../../components/display';
import { Text, useReduceMotion, useTheme } from '../../theme';
import { barRatio, clockAt, formatTimer, type Recording } from './recordingModel';
import { useRecording } from './RecordingContext';
import { Screen } from '../../components/Screen';

const START = '10:30';
const BARS = 5;

function LevelBars({ paused, reduceMotion }: { paused: boolean; reduceMotion: boolean }) {
  const { colors } = useTheme();
  const values = useRef(Array.from({ length: BARS }, () => new Animated.Value(0.5))).current;
  const fixed = barRatio({ paused, reduceMotion });

  useEffect(() => {
    if (fixed !== null) {
      values.forEach((v) => v.setValue(fixed));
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
  }, [fixed, values]);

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

// 녹음 탭: 녹음 전에는 대기 화면, 시작하면 녹음 중 화면. 상태는 RecordingProvider가 쥐어 탭을 옮겨도 이어진다.
export function RecordingScreen() {
  const { session, start } = useRecording();
  return session ? <RecordingActive rec={session} /> : <RecordingIdle onStart={start} />;
}

function RecordingIdle({ onStart }: { onStart: () => void }) {
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 16, paddingBottom: 96 }}>
        <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
          강의 녹음
        </Text>
        <Text variant="body" style={{ color: colors.fg2, marginTop: 8 }}>
          마감·시험·과제 변경만 골라내고, 수업 내용은 저장하지 않아요.
        </Text>
        <View style={{ marginTop: 28, alignSelf: 'flex-start' }}>
          <Button title="녹음 시작" onPress={onStart} large />
        </View>
      </View>
    </Screen>
  );
}

function RecordingActive({ rec }: { rec: Recording }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const { togglePause, mark, end } = useRecording();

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
          회로이론
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
          {`월·수 10:30–11:45 · ${rec.paused ? '일시정지됨' : '녹음 중'}`}
        </Text>

        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text variant="timer">{formatTimer(rec.elapsedSec)}</Text>
          <View style={{ marginTop: 12 }}>
            <LevelBars paused={rec.paused} reduceMotion={reduceMotion} />
          </View>
        </View>

        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 20 }}>
          교수님이 말한 마감·시험·과제 변경만 골라내요. 수업 내용은 저장하지 않아요.
        </Text>

        <View
          style={{ marginTop: 16, borderRadius: 18, backgroundColor: colors.grouped, padding: 14 }}
        >
          <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
            찾은 공지 1건
          </Text>
          <View style={{ marginTop: 10, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <StatusTag tone="changed">변경</StatusTag>
              <Text variant="body">11:02 · 퀴즈 날짜 변경</Text>
            </View>
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              수업 끝나고 확인할게요
            </Text>
            {rec.marksSec.map((s, i) => (
              <View
                key={`${s}-${i}`}
                style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
              >
                <StatusTag tone="fill">표시</StatusTag>
                <Text variant="body">{`${clockAt(START, s)} · 직접 표시한 순간`}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text variant="subhead" style={{ color: colors.fg3, marginTop: 12 }}>
          녹음은 공지 확인 후 바로 지워요
        </Text>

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
              {rec.paused ? '다시 듣기' : '일시정지'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              end();
              router.push('/record-done');
            }}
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
