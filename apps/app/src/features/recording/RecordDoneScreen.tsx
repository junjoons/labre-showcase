import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, TOUCH_MIN } from '../../components/display';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useData } from '../../data';
import { Text, useTheme } from '../../theme';
import { clockOf, formatLength, totalMs } from './recordingModel';
import { statusLine } from './recordingStatus';
import { useRecording } from './RecordingContext';
import { useRecordingRows } from './useRecordingRows';

/** 기기 원본·서버 처리 안내(첫 녹음 책임 문구 v2-rec와 같은 사실). */
export const REC_DATA_NOTE =
  '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요. 설정 › 내 데이터 모두 삭제로 지울 수 있어요.';

// S-10 녹음 끝: 과목 고르기, 메타, 올리기 진행(기기 업로드 작업 기준), 처리 상태 한 줄(서버 recordings, 화면이 떠 있을 때만 10초마다).
// 요약·공지 카드는 뒤 앱 카드다. 지금은 자리만 둔다.
export function RecordDoneScreen() {
  const { colors } = useTheme();
  const data = useData();
  const params = useLocalSearchParams<{ id?: string }>();
  const rec = useRecording();
  const id = params.id ?? rec.lastSaved?.id ?? null;
  const m = id ? rec.manifest(id) : null;
  const { rows, refresh } = useRecordingRows(id ? [id] : [], rec.resumeUpload);
  const row = id ? (rows.get(id) ?? null) : null;
  const [courses, setCourses] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    data.getCourses().then(
      (c) => alive && setCourses(c),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data]);

  const course = m?.upload?.course ?? null;
  const choices = course && !courses.includes(course) ? [course, ...courses] : courses;
  const status = statusLine(m?.upload, row);
  const prog = id ? rec.progress(id) : null;
  const uploading = !row || row.status === 'uploading';

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{
        minHeight: TOUCH_MIN,
        paddingHorizontal: 14,
        borderRadius: 22,
        justifyContent: 'center',
        backgroundColor: on ? colors.accent : colors.bg,
      }}
    >
      <Text
        variant="subhead"
        style={{ color: on ? colors.accentFg : colors.fg, fontWeight: '600' }}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Screen tone="grouped">
      <ScreenHeader
        kind="close"
        trailing={
          <Text variant="headline" style={{ fontWeight: '600' }}>
            수업 녹음 끝
          </Text>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {m && id ? (
          <>
            <Text variant="headline" style={{ fontWeight: '600' }}>
              어느 수업이었어요?
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 10 }}
            >
              {choices.map((c) => chip(c, course === c, () => rec.setCourse(id, c)))}
              {chip('과목 없음', course === null, () => rec.setCourse(id, null))}
            </ScrollView>

            <Text variant="subhead" style={{ color: colors.fg2, marginTop: 8 }}>
              {[
                course ?? '과목 없음',
                `${clockOf(m.started_at)}–${clockOf(m.ended_at ?? m.health_at)}`,
                formatLength(totalMs(m)),
              ].join(' · ')}
            </Text>
            <Text variant="title1" style={{ fontWeight: '700', marginTop: 6 }}>
              {status.text}
            </Text>
            {uploading && prog && prog.total > 0 ? (
              <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
                {`조각 ${prog.sent}/${prog.total} 올림`}
              </Text>
            ) : null}
            {status.canRetry ? (
              <View style={{ marginTop: 12, alignSelf: 'flex-start' }}>
                <Button
                  variant="secondary"
                  title="다시 올리기"
                  onPress={() => void rec.retryUpload(id, row).then(refresh)}
                />
              </View>
            ) : null}

            <View
              style={{ marginTop: 20, borderRadius: 20, backgroundColor: colors.bg, padding: 16 }}
            >
              <Text variant="body" style={{ color: colors.fg2 }}>
                정리가 끝나면 대화방에서 알려 드릴게요
              </Text>
            </View>
          </>
        ) : (
          <Text variant="body" style={{ color: colors.fg2 }}>
            녹음을 찾지 못했어요.
          </Text>
        )}

        <Text variant="subhead" style={{ color: colors.fg3, marginTop: 20 }}>
          {REC_DATA_NOTE}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.dismissTo('/')}
          style={{
            marginTop: 20,
            minHeight: TOUCH_MIN,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text variant="headline" style={{ color: colors.accent, fontWeight: '600' }}>
            대화로 돌아가기
          </Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
