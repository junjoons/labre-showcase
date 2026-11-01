import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, View } from 'react-native';
import { StatusTag } from '../../components/display';
import { Text, useTheme } from '../../theme';
import {
  barRatio,
  clockAt,
  formatTimer,
  initialRecording,
  mark,
  tick,
  togglePause,
  type Recording,
} from './recordingModel';

const START = '10:30';
const BARS = 5;

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduce(v));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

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

export function RecordingScreen() {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const [rec, setRec] = useState<Recording>(initialRecording);

  useEffect(() => {
    if (rec.paused) return;
    const id = setInterval(() => setRec((r) => tick(r)), 1000);
    return () => clearInterval(id);
  }, [rec.paused]);

  const btn = {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.fill,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 16 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="대화로 돌아가기"
        onPress={() => router.back()}
      >
        <Text size={15} style={{ color: colors.accent }}>
          ‹ 대화
        </Text>
      </Pressable>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <Text size={13} style={{ color: colors.recFg, marginTop: 16 }}>
          수업 녹음
        </Text>
        <Text size={34} style={{ fontWeight: '700', marginTop: 4 }}>
          회로이론
        </Text>
        <Text size={15} style={{ color: colors.fg2, marginTop: 4 }}>
          {`월·수 10:30–11:45 · ${rec.paused ? '일시정지됨' : '녹음 중'}`}
        </Text>

        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Text size={64} style={{ fontWeight: '300', fontVariant: ['tabular-nums'] }}>
            {formatTimer(rec.elapsedSec)}
          </Text>
          <View style={{ marginTop: 12 }}>
            <LevelBars paused={rec.paused} reduceMotion={reduceMotion} />
          </View>
        </View>

        <Text size={15} style={{ color: colors.fg2, marginTop: 20 }}>
          교수님이 말한 마감·시험·과제 변경만 골라내요. 수업 내용은 저장하지 않아요.
        </Text>

        <View
          style={{ marginTop: 16, borderRadius: 18, backgroundColor: colors.grouped, padding: 14 }}
        >
          <Text size={15} style={{ fontWeight: '600' }}>
            찾은 공지 1건
          </Text>
          <View style={{ marginTop: 10, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <StatusTag tone="changed">변경</StatusTag>
              <Text size={15}>11:02 · 퀴즈 날짜 변경</Text>
            </View>
            <Text size={13} style={{ color: colors.fg2 }}>
              수업 끝나고 확인할게요
            </Text>
            {rec.marksSec.map((s, i) => (
              <View
                key={`${s}-${i}`}
                style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
              >
                <StatusTag tone="fill">표시</StatusTag>
                <Text size={15}>{`${clockAt(START, s)} · 직접 표시한 순간`}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text size={13} style={{ color: colors.fg3, marginTop: 12 }}>
          녹음은 공지 확인 후 바로 지워요
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRec((r) => togglePause(r))}
            style={btn}
          >
            <Text size={17} style={{ fontWeight: '600' }}>
              {rec.paused ? '다시 듣기' : '일시정지'}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setRec((r) => mark(r))} style={btn}>
            <Text size={17} style={{ fontWeight: '600' }}>
              방금 표시
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/record-done')}
            style={{ ...btn, backgroundColor: colors.recFg }}
          >
            <Text size={17} style={{ fontWeight: '600', color: colors.accentFg }}>
              수업 끝
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
