import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Settings, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomEdge } from '../../components/BottomEdge';
import { GlassButton, TOUCH_MIN } from '../../components/display';
import { GlassChip, GlassGroup } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { TopEdge } from '../../components/TopEdge';
import { useData } from '../../data';
import { MOCK_DONE_ID, MOCK_PROGRESS_ID, MOCK_QUIET_ID } from '../../data/mockLecture';
import { Text, useTheme } from '../../theme';
import { MarkdownText } from '../chat/MarkdownText';
import { parseMarkdown } from '../chat/markdown';
import { LectureItemCard } from './LectureItemCard';
import { REC_DATA_NOTE } from './recConsent';
import { itemView, markLine, notesCaption, splitItems, doneSection } from './lectureModel';
import { doneActions, doneChip, doneMeta, doneProgress, doneSections } from './recordDoneView';
import { totalMs } from './recordingModel';
import { useRecording } from './RecordingContext';
import { FloatingButton, NoticeRow, Panel, Section, StatusChip } from './recordingParts';
import { useLecture } from './useLecture';
import { useRecordingRows } from './useRecordingRows';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

/** QA 빌드 전용: launch arg -qaScrollY <pt>로 긴 화면의 아래쪽 장면을 정지 캡처한다(내용이 읽힌 뒤 한 번 내려간다). */
const qaScrollY = () =>
  process.env.EXPO_PUBLIC_QA === '1' ? Number(Settings.get('qaScrollY')) || 0 : 0;

/** QA 빌드 전용: -qaRecordScene 의 S-10 장면 -> 열 녹음. 기기 녹음 장면(uploading·failed)은 qaRecordScene.ts가 만든다. */
const QA_DONE_SCENES: Record<string, string> = {
  done: MOCK_DONE_ID,
  transcribing: MOCK_PROGRESS_ID,
  quiet: MOCK_QUIET_ID,
  uploading: '<가림:uuid-4>',
  failed: '<가림:uuid-5>',
};

/**
 * QA 빌드 전용: id 없이 열면(-qaRoute /record-done) 목의 정리가 끝난 녹음을 연다. launch arg -qaRecordScene
 * transcribing(받아쓰는 중 42%)·quiet(정리 끝, 일정 없음)·uploading(올리는 중)·failed(올리기 실패)로 다른 장면을 연다.
 * 일반 번들에서는 상수 분기로 빠진다.
 */
function qaSceneId(): string | null {
  if (process.env.EXPO_PUBLIC_QA !== '1') return null;
  return QA_DONE_SCENES[String(Settings.get('qaRecordScene') ?? '')] ?? MOCK_DONE_ID;
}

// S-10 수업 정리(D-239 리퀴드 글래스): 위에 떠 있는 유리 띠(닫기·과목·상태 칩), 그 아래로 스크롤되는 불투명 본문
// (머리 → 요약 → 확인할 일정 → 중요 표시한 지점 → 그 밖), 아래에 떠 있는 유리 조작. 본문은 띠와 조작 뒤로 지나가며 흐려진다.
// 데이터: 서버 recordings(화면이 떠 있을 때만 10초마다), 정리가 끝나면 lecture_notes·lecture_items(RLS 자기 것만).
export function RecordDoneScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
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
  const [headerH, setHeaderH] = useState(insets.top + 60);
  const [barH, setBarH] = useState(insets.bottom + 68);
  const [heroEnd, setHeroEnd] = useState(Number.POSITIVE_INFINITY);
  const [scrolled, setScrolled] = useState(false);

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
  const meta = doneMeta(startIso, endIso, lengthMs);

  const found = m !== null || row !== null;
  // 서버 행을 처음 읽는 중이면 '찾지 못했어요'를 먼저 보이지 않는다
  const looking = id !== null && !found && !loaded;
  const waiting = !ready && status.tone === 'progress';
  const chip = found ? doneChip(status, row) : null;
  const ratio = doneProgress(row, uploading ? prog : null);
  const actions = found && id ? doneActions(status) : ['chat' as const];
  const blocks = ready ? doneSections(lecture.notes, split) : [];
  const title = course ?? '과목 없음';
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const pill = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{
        minHeight: TOUCH_MIN,
        paddingHorizontal: 16,
        borderRadius: TOUCH_MIN / 2,
        justifyContent: 'center',
        backgroundColor: on ? colors.accent : colors.fill,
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

  const block = (key: (typeof blocks)[number]['key']) => {
    switch (key) {
      case 'summary':
        return (
          <Panel>
            {lecture.notes!.quickReview.map((line, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                {/* 글머리는 같은 글자 크기의 글자라 큰 글자에서도 첫 줄에 맞는다 */}
                <Text variant="body" style={{ color: colors.fg3 }} accessibilityElementsHidden>
                  •
                </Text>
                <Text variant="body" style={{ flex: 1 }}>
                  {line}
                </Text>
              </View>
            ))}
          </Panel>
        );
      case 'schedule':
        return split && split.dated.length > 0 ? (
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
          </View>
        ) : null;
      case 'marks':
        return (
          <Panel style={{ gap: 0, paddingVertical: 6 }}>
            {lecture.notes!.marks.map((mk, i) => (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 10,
                  paddingVertical: 10,
                  borderTopWidth: i === 0 ? 0 : 0.5,
                  borderTopColor: colors.sep,
                }}
              >
                <View style={{ paddingTop: 2 }}>
                  <Icon name="flag" size={16} color={colors.recFg} />
                </View>
                <Text variant="subhead" plain style={{ flex: 1 }}>
                  {markLine(mk)}
                </Text>
              </View>
            ))}
          </Panel>
        );
      case 'undated':
        return (
          <Panel>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`일정 아닌 공지 ${split!.undated.length}건`}
              accessibilityState={{ expanded: openUndated }}
              onPress={() => setOpenUndated((o) => !o)}
              style={{
                minHeight: TOUCH_MIN,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Text variant="headline" style={{ flex: 1 }}>
                {`${split!.undated.length}건 ${openUndated ? '접기' : '펼치기'}`}
              </Text>
              <View style={{ transform: [{ rotate: openUndated ? '-90deg' : '90deg' }] }}>
                <Icon name="chevron-right" size={18} color={colors.fg3} />
              </View>
            </Pressable>
            {openUndated
              ? split!.undated.map((v) => (
                  <View key={v.id} style={{ gap: 4 }}>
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
          </Panel>
        );
      case 'detail':
        return (
          <Panel>
            <MarkdownText blocks={parseMarkdown(lecture.notes!.detailedNotes)} color={colors.fg} />
          </Panel>
        );
    }
  };

  return (
    <Screen tone="grouped" top={false} bottom={false}>
      <ScrollView
        ref={scrollRef}
        scrollEventThrottle={64}
        onScroll={(e) => {
          const past = e.nativeEvent.contentOffset.y + headerH > heroEnd;
          if (past !== scrolled) setScrolled(past);
        }}
        contentContainerStyle={{
          paddingTop: headerH + 8,
          paddingBottom: barH + 24,
          paddingHorizontal: 16,
          gap: 24,
        }}
      >
        {found && id ? (
          <>
            {/* 머리: 과목·날짜·시각·길이 한 묶음. 진행 중이면 진행 막대와 알림 약속 */}
            <View
              onLayout={(e) => setHeroEnd(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
              style={{ gap: 12 }}
            >
              <View style={{ gap: 4, paddingHorizontal: 4 }}>
                <Text variant="footnote" style={{ color: colors.fg2, fontWeight: '600' }}>
                  수업 정리
                </Text>
                <Text variant="title1" accessibilityRole="header">
                  {title}
                </Text>
                {meta ? (
                  <Text variant="subhead" plain style={{ color: colors.fg2 }}>
                    {meta}
                  </Text>
                ) : null}
              </View>

              {waiting ? (
                <Panel>
                  {ratio !== null ? (
                    <View
                      accessible
                      accessibilityRole="progressbar"
                      accessibilityLabel={status.text}
                      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
                      style={{ height: 6, borderRadius: 3, backgroundColor: colors.fill }}
                    >
                      <View
                        style={{
                          width: `${Math.max(2, ratio * 100)}%`,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: colors.accent,
                        }}
                      />
                    </View>
                  ) : null}
                  {uploading && prog && prog.total > 0 ? (
                    <Text variant="footnote" plain style={{ color: colors.fg2 }}>
                      {`조각 ${prog.sent}/${prog.total} 올림`}
                    </Text>
                  ) : null}
                  <Text variant="subhead" style={{ color: colors.fg2 }}>
                    정리가 끝나면 대화방에서 알려 드릴게요
                  </Text>
                </Panel>
              ) : null}

              {status.tone === 'warn' || status.tone === 'error' ? (
                <NoticeRow notice={{ tone: status.tone, text: status.text, action: null }} />
              ) : null}
            </View>

            {m && !ready ? (
              <Section title="어느 수업이었어요?">
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginHorizontal: -16 }}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
                >
                  {choices.map((c) => pill(c, course === c, () => rec.setCourse(id, c)))}
                  {pill('과목 없음', course === null, () => rec.setCourse(id, null))}
                </ScrollView>
              </Section>
            ) : null}

            {ready && lecture.failed ? (
              <NoticeRow
                notice={{
                  tone: 'error',
                  text: '정리를 읽지 못했어요. 잠시 뒤 다시 읽어요.',
                  action: null,
                }}
              />
            ) : null}

            {blocks.map((b) => (
              <Section key={b.key} title={b.title}>
                {b.empty ? (
                  <Panel>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Icon name="calendar" size={18} color={colors.fg3} />
                      <Text variant="subhead" style={{ color: colors.fg2, flex: 1 }}>
                        {b.empty}
                      </Text>
                    </View>
                  </Panel>
                ) : (
                  block(b.key)
                )}
              </Section>
            ))}
          </>
        ) : looking ? null : (
          <Text variant="body" style={{ color: colors.fg2, paddingHorizontal: 4 }}>
            녹음을 찾지 못했어요.
          </Text>
        )}

        <Text variant="footnote" style={{ color: colors.fg3, paddingHorizontal: 4 }}>
          {ready ? notesCaption() : REC_DATA_NOTE}
        </Text>
      </ScrollView>

      {/* 아래: 본문이 조작 뒤로 화면 끝까지 지나가고 맨 아래만 옅게 흐려진다(투명도 줄이기면 불투명 띠) */}
      <BottomEdge overlayHeight={barH} color={colors.grouped} />
      <View
        pointerEvents="box-none"
        onLayout={(e) => setBarH(Math.ceil(e.nativeEvent.layout.height))}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        }}
      >
        <GlassGroup style={{ flexDirection: 'row', gap: 10 }}>
          {actions.map((a) =>
            a === 'retry' ? (
              <FloatingButton
                key={a}
                primary
                title="다시 올리기"
                onPress={() => void rec.retryUpload(id!, row).then(refresh)}
              />
            ) : (
              <FloatingButton
                key={a}
                title="대화로 돌아가기"
                onPress={() => router.dismissTo('/')}
              />
            ),
          )}
        </GlassGroup>
      </View>

      {/* 위: 본문이 상태 표시줄·띠 뒤까지 지나가며 점진 블러로 흐려진다. 과목 칩은 머리가 띠 뒤로 지나간 뒤에만(같은 글 두 번 금지) */}
      <TopEdge height={headerH} color={colors.grouped} />
      <View
        pointerEvents="box-none"
        onLayout={(e) => setHeaderH(Math.ceil(e.nativeEvent.layout.height))}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          paddingTop: insets.top + 6,
          paddingBottom: 8,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <GlassButton label="닫기" onPress={close}>
          <Icon name="x" size={22} color={colors.fg} />
        </GlassButton>
        <View style={{ flex: 1, alignItems: 'center' }}>
          {scrolled ? (
            <GlassChip style={{ maxWidth: '100%' }}>
              <Text variant="sectionLabel" numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            </GlassChip>
          ) : null}
        </View>
        {chip ? (
          <StatusChip label={chip.label} tone={chip.tone} />
        ) : (
          <View style={{ width: TOUCH_MIN }} />
        )}
      </View>
    </Screen>
  );
}
