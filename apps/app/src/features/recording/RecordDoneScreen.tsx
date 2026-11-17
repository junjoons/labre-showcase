import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Settings, View } from 'react-native';
import { Button, Card, TOUCH_MIN } from '../../components/display';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useData } from '../../data';
import { MOCK_DONE_ID, MOCK_PROGRESS_ID } from '../../data/mockLecture';
import { Text, useTheme } from '../../theme';
import { MarkdownText } from '../chat/MarkdownText';
import { parseMarkdown } from '../chat/markdown';
import { LectureItemCard } from './LectureItemCard';
import { itemView, markLine, notesCaption, splitItems, doneSection } from './lectureModel';
import { clockOf, formatLength, totalMs } from './recordingModel';
import { useRecording } from './RecordingContext';
import { useLecture } from './useLecture';
import { useRecordingRows } from './useRecordingRows';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

/** QA 빌드 전용: launch arg -qaScrollY <pt>로 긴 화면의 아래쪽 장면을 정지 캡처한다(내용이 읽힌 뒤 한 번 내려간다). */
const qaScrollY = () =>
  process.env.EXPO_PUBLIC_QA === '1' ? Number(Settings.get('qaScrollY')) || 0 : 0;

/**
 * QA 빌드 전용: id 없이 열면(-qaRoute /record-done) 목의 정리가 끝난 녹음을 연다. launch arg -qaRecordScene transcribing이면
 * 받아쓰는 중 녹음을 연다(done은 기본값과 같다). 일반 번들에서는 상수 분기로 빠진다.
 */
function qaSceneId(): string | null {
  if (process.env.EXPO_PUBLIC_QA !== '1') return null;
  return Settings.get('qaRecordScene') === 'transcribing' ? MOCK_PROGRESS_ID : MOCK_DONE_ID;
}

/** 기기 원본·서버 처리 안내(첫 녹음 책임 문구 v2-rec와 같은 사실). 받아쓰기 전에 보이는 줄이다. */
export const REC_DATA_NOTE =
  '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요. 설정 › 내 데이터 모두 삭제로 지울 수 있어요.';

function Label({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="sectionLabel"
      accessibilityRole="header"
      style={{ color: colors.fg2, fontWeight: '600', marginBottom: 8 }}
    >
      {children}
    </Text>
  );
}

// S-10 수업 녹음 끝: 과목 고르기, 메타, 처리 상태 한 줄(서버 recordings, 화면이 떠 있을 때만 10초마다),
// 정리가 끝나면 빠른 복습·말로 한 공지 카드·내가 표시한 순간·상세 노트(lecture_notes·lecture_items, RLS 자기 것만).
export function RecordDoneScreen() {
  const { colors } = useTheme();
  const data = useData();
  const params = useLocalSearchParams<{ id?: string }>();
  const rec = useRecording();
  const id = params.id ?? rec.lastSaved?.id ?? qaSceneId();
  const m = id ? rec.manifest(id) : null;
  const { rows, refresh, loaded } = useRecordingRows(id ? [id] : [], rec.resumeUpload);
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

  const section = doneSection(m?.upload, row);
  const ready = section.kind === 'notes';
  const lecture = useLecture(id, ready);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const qaY = qaScrollY();
  useEffect(() => {
    if (qaY > 0 && lecture.items) {
      const t = setTimeout(() => scrollRef.current?.scrollTo({ y: qaY, animated: false }), 400);
      return () => clearTimeout(t);
    }
  }, [qaY, lecture.items]);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [openUndated, setOpenUndated] = useState(false);

  const split = useMemo(() => (lecture.items ? splitItems(lecture.items) : null), [lecture.items]);
  const viewOf = (itemId: string) => {
    const raw = lecture.items!.find((i) => i.id === itemId)!;
    return itemView(raw, picks[itemId]);
  };

  const course = m?.upload?.course ?? row?.courseName ?? null;
  const choices = course && !courses.includes(course) ? [course, ...courses] : courses;
  const status = section.line;
  const prog = id ? rec.progress(id) : null;
  const uploading = !row || row.status === 'uploading';

  // 메타: 기기 녹음이면 manifest(올리기 전에도 있음), 다른 기기·목 녹음이면 서버 행
  const startIso = m?.started_at ?? row?.startedAt ?? null;
  const endIso = m ? (m.ended_at ?? m.health_at) : (row?.endedAt ?? null);
  const lengthMs = m
    ? totalMs(m)
    : row?.endedAt
      ? Date.parse(row.endedAt) - Date.parse(row.startedAt)
      : null;
  const meta = [
    course ?? '과목 없음',
    startIso && endIso ? `${clockOf(startIso)}–${clockOf(endIso)}` : null,
    lengthMs !== null && lengthMs > 0 ? formatLength(lengthMs) : null,
  ]
    .filter(Boolean)
    .join(' · ');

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

  const found = m !== null || row !== null;
  // 서버 행을 처음 읽는 중이면 '찾지 못했어요'를 먼저 보이지 않는다
  const looking = id !== null && !found && !loaded;
  const waiting = !ready && status.tone === 'progress';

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
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {found && id ? (
          <>
            {m && !ready ? (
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
              </>
            ) : null}

            <Text variant="subhead" plain style={{ color: colors.fg2, marginTop: 8 }}>
              {meta}
            </Text>
            <Text variant="title1" plain style={{ fontWeight: '700', marginTop: 6 }}>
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

            {waiting ? (
              <View
                style={{ marginTop: 20, borderRadius: 20, backgroundColor: colors.bg, padding: 16 }}
              >
                <Text variant="body" style={{ color: colors.fg2 }}>
                  정리가 끝나면 대화방에서 알려 드릴게요
                </Text>
              </View>
            ) : null}

            {ready ? (
              <>
                {lecture.failed ? (
                  <Text variant="footnote" style={{ color: colors.destructive, marginTop: 12 }}>
                    정리를 읽지 못했어요. 잠시 뒤 다시 읽어요.
                  </Text>
                ) : null}

                {lecture.notes && lecture.notes.quickReview.length > 0 ? (
                  <View style={{ marginTop: 20 }}>
                    <Label>빠른 복습</Label>
                    <Card>
                      {lecture.notes.quickReview.map((line, i) => (
                        <Text key={i} variant="body" style={{ marginTop: i === 0 ? 0 : 6 }}>
                          {`· ${line}`}
                        </Text>
                      ))}
                    </Card>
                  </View>
                ) : null}

                {split ? (
                  <View style={{ marginTop: 20 }}>
                    <Label>말로 한 공지</Label>
                    {split.dated.length === 0 && split.undated.length === 0 ? (
                      <Text variant="subhead" style={{ color: colors.fg2, paddingHorizontal: 16 }}>
                        수업에서 말로 한 일정은 찾지 못했어요.
                      </Text>
                    ) : (
                      <View style={{ gap: 12 }}>
                        {split.dated.map((v) => {
                          const view = viewOf(v.id);
                          return (
                            <LectureItemCard
                              key={v.id}
                              view={view}
                              picked={view.picked}
                              onPick={(ymd) => setPicks((p) => ({ ...p, [v.id]: ymd }))}
                              onDecide={(d) =>
                                lecture.decide(
                                  v.id,
                                  d,
                                  d === 'approve' ? (view.picked ?? undefined) : undefined,
                                )
                              }
                              onUndo={() => lecture.decide(v.id, 'undo')}
                            />
                          );
                        })}
                        {split.undated.length > 0 ? (
                          <Card>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`일정 아닌 공지 ${split.undated.length}건`}
                              accessibilityState={{ expanded: openUndated }}
                              onPress={() => setOpenUndated((o) => !o)}
                              style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
                            >
                              <Text variant="headline" style={{ fontWeight: '600' }}>
                                {`일정 아닌 공지 ${split.undated.length}건 ${openUndated ? '접기' : '펼치기'}`}
                              </Text>
                            </Pressable>
                            {openUndated
                              ? split.undated.map((v) => (
                                  <View key={v.id} style={{ marginTop: 10 }}>
                                    <Text variant="subhead" style={{ fontWeight: '600' }}>
                                      {v.title}
                                    </Text>
                                    <Text variant="footnote" plain style={{ color: colors.fg2 }}>
                                      {v.heardLine}
                                    </Text>
                                    <Text variant="subhead">{`“${v.quote}”`}</Text>
                                  </View>
                                ))
                              : null}
                          </Card>
                        ) : null}
                      </View>
                    )}
                  </View>
                ) : null}

                {lecture.notes && lecture.notes.marks.length > 0 ? (
                  <View style={{ marginTop: 20 }}>
                    <Label>내가 표시한 순간</Label>
                    <Card>
                      {lecture.notes.marks.map((mk, i) => (
                        <Text
                          key={i}
                          variant="subhead"
                          plain
                          style={{ marginTop: i === 0 ? 0 : 8 }}
                        >
                          {markLine(mk)}
                        </Text>
                      ))}
                    </Card>
                  </View>
                ) : null}

                {lecture.notes && lecture.notes.detailedNotes.trim() ? (
                  <View style={{ marginTop: 20 }}>
                    <Label>상세 노트</Label>
                    <Card>
                      <MarkdownText
                        blocks={parseMarkdown(lecture.notes.detailedNotes)}
                        color={colors.fg}
                      />
                    </Card>
                  </View>
                ) : null}
              </>
            ) : null}
          </>
        ) : looking ? null : (
          <Text variant="body" style={{ color: colors.fg2 }}>
            녹음을 찾지 못했어요.
          </Text>
        )}

        <Text variant="subhead" style={{ color: colors.fg3, marginTop: 20 }}>
          {ready ? notesCaption() : REC_DATA_NOTE}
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
