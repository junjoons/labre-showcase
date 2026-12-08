import { useFocusEffect, useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { TAB_TITLE_VARIANT } from '../../components/display';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TopScrim } from '../../components/TopScrim';
import { useData, useDemo, useSyncLabel } from '../../data';
import { Text, useTheme } from '../../theme';
import { TAB_BAR_CLEARANCE } from '../nav/routes';
import { DEMO } from '../onboarding/demo';
import {
  buildCalendar,
  defaultSelectedYmdForMonth,
  monthRange,
  shiftMonth,
  todayTarget,
  type ScheduleViewMode,
} from './calendarModel';
import { CalendarView } from './CalendarView';
import { KindChips } from './KindChips';
import { runPullRefresh, shouldReloadOnFocus } from './refreshPolicy';
import { ScheduleEmpty } from './ScheduleEmpty';
import {
  buildSchedule,
  scheduleDetailHref,
  type ScheduleFilter,
  type ScheduleListRow,
} from './scheduleModel';
import { EndedSection, ScheduleSection } from './ScheduleSection';
import {
  FOOTER_TOKENS,
  HEADER_TOKENS,
  SCHEDULE_COLORS,
  SCREEN_TOKENS,
  VIEW_SWITCH_TOKENS,
} from './scheduleTokens';
import { useSchedule } from './useSchedule';
import { ViewSwitch } from './ViewSwitch';

export function WeekScreen() {
  const { scheme, colors } = useTheme();
  const scheduleColors = SCHEDULE_COLORS[scheme];
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const data = useData();
  const { state, reload, loadRange } = useSchedule();
  const synced = useSyncLabel();
  const demo = useDemo();
  const [view, setView] = useState<ScheduleViewMode>('list');
  const [filter, setFilter] = useState<ScheduleFilter>('all');
  const [endedOpen, setEndedOpen] = useState(false);
  const [calendarCursor, setCalendarCursor] = useState(() => todayTarget(data.now()));

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // 학생이 목록을 직접 밀어서 만든 마지막 스크롤 값. 처음 열 때 스크롤 이벤트는 안전 영역 안쪽 여백을 빼고 0을 알려 주므로,
  // 손대지 않은 값은 믿지 않는다(그 값으로 되돌리면 안전 영역만큼 아래로 밀린다).
  const listScrollYRef = useRef<number | null>(null);
  const draggedRef = useRef(false);
  const prevViewRef = useRef<ScheduleViewMode>('list');
  const pendingScrollRef = useRef<number | null>(null);

  const viewRef = useRef(view);
  viewRef.current = view;
  const cursorYmRef = useRef(calendarCursor.ym);
  cursorYmRef.current = calendarCursor.ym;

  // 다시 읽기: 목록 범위를 읽고, 달력이면 보고 있는 달도 다시 읽는다.
  const reloadAll = useCallback(async () => {
    await reload();
    if (viewRef.current === 'calendar') {
      const range = monthRange(cursorYmRef.current);
      await loadRange({ fromYmd: range.from, toYmd: range.to });
    }
  }, [reload, loadRange]);

  // 탭이 눈에 들어올 때마다(첫 진입, 다른 탭에서 돌아올 때, 대화의 [일정 보기]로 올 때) 다시 읽는다. 5초 안에 또 읽지는 않는다(탭은 앱 시작 때 이미 마운트돼 시작 때 읽은 데이터가 낡을 수 있다).
  const lastLoadedAtRef = useRef<number | null>(null);
  const loadedNow = state.data?.now;
  useEffect(() => {
    if (loadedNow) lastLoadedAtRef.current = Date.now();
  }, [loadedNow]);
  useFocusEffect(
    useCallback(() => {
      if (shouldReloadOnFocus({ lastLoadedAt: lastLoadedAtRef.current, now: Date.now() })) {
        void reloadAll().catch(() => undefined);
      }
    }, [reloadAll]),
  );

  // 당겨서 새로고침(목록·달력 모두 같은 스크롤 뷰).
  const [pulling, setPulling] = useState(false);
  const pullBusyRef = useRef(false);
  const handlePull = useCallback(() => {
    void runPullRefresh({
      reload: reloadAll,
      isBusy: () => pullBusyRef.current,
      setBusy: (busy) => {
        pullBusyRef.current = busy;
        setPulling(busy);
      },
    });
  }, [reloadAll]);

  const ready = state.status === 'ready';
  useEffect(() => {
    if (view !== 'calendar' || !ready) return;
    const range = monthRange(calendarCursor.ym);
    void loadRange({ fromYmd: range.from, toYmd: range.to });
  }, [view, calendarCursor.ym, ready, loadRange]);

  // 목록·달력은 스크롤 뷰를 새로 만든다(key). 새 뷰는 안전 영역까지 계산한 진짜 맨 위에서 시작하므로 달력은 따로 맞출 값이 없다.
  // (옛 방식: scrollTo(0)이 안전 영역만큼 아래에 닿아 달력이 밀린 채 열렸다.) 목록으로 돌아올 때만 보던 자리를 되돌린다.
  useEffect(() => {
    const prev = prevViewRef.current;
    prevViewRef.current = view;
    if (prev === view) return;
    draggedRef.current = false;
    if (view !== 'list') return;
    const targetY = listScrollYRef.current;
    if (targetY === null) return;
    // 새 화면의 크기가 정해지기 전에 스크롤하면 iOS가 옛 위치로 되돌린다. 크기가 바뀐 직후(onContentSizeChange)에도 한 번 더 맞춘다.
    pendingScrollRef.current = targetY;
    const frame = requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: false });
    });
    const clear = setTimeout(() => {
      pendingScrollRef.current = null;
    }, 400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(clear);
    };
  }, [view]);

  const handleContentSizeChange = useCallback(() => {
    const y = pendingScrollRef.current;
    if (y === null) return;
    scrollRef.current?.scrollTo({ y, animated: false });
  }, []);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      // 0보다 큰 값은 안쪽 여백과 상관없이 실제로 내려간 값이라 손으로 밀지 않았어도 믿는다.
      if (view === 'list' && (draggedRef.current || y > 0)) listScrollYRef.current = y;
    },
    [view],
  );

  const model = useMemo(
    () => (state.data ? buildSchedule({ ...state.data, filter }) : null),
    [state.data, filter],
  );

  const calendarModel = useMemo(() => {
    if (!state.data || view !== 'calendar') return null;
    const entries = [...state.data.overdue.items, ...state.data.items, ...state.data.reminders];
    return buildCalendar({
      ym: calendarCursor.ym,
      selectedYmd: calendarCursor.ymd,
      entries,
      undated: state.data.undated,
      now: state.data.now,
      filter,
    });
  }, [state.data, view, calendarCursor, filter]);

  const openRow = useCallback(
    (row: ScheduleListRow) => router.push(scheduleDetailHref(row)),
    [router],
  );

  const handleSelectDay = useCallback((ymd: string) => {
    setCalendarCursor((prev) => ({ ...prev, ymd }));
  }, []);

  const handleShiftMonth = useCallback(
    (delta: -1 | 1) => {
      const now = state.data?.now ?? data.now();
      setCalendarCursor((prev) => {
        const nextYm = shiftMonth(prev.ym, delta);
        return { ym: nextYm, ymd: defaultSelectedYmdForMonth(nextYm, now) };
      });
    },
    [state.data?.now, data],
  );

  const handlePressToday = useCallback(() => {
    const now = state.data?.now ?? data.now();
    setCalendarCursor(todayTarget(now));
  }, [state.data?.now, data]);

  // 스크롤 뷰가 화면 바로 아래 첫 자식이어야 iOS 26 탭 바가 스크롤에 따라 줄어든다. 안전 영역과 탭 바 높이는 시스템이 안쪽 여백으로 처리한다.
  return (
    <>
      <ScrollView
        key={view}
        ref={scrollRef}
        onScroll={handleScroll}
        onScrollBeginDrag={() => {
          draggedRef.current = true;
        }}
        onContentSizeChange={handleContentSizeChange}
        scrollEventThrottle={16}
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={handlePull} tintColor={colors.accent} />
        }
        contentContainerStyle={{
          paddingTop: SCREEN_TOKENS.padTop,
          paddingBottom: TAB_BAR_CLEARANCE + SCREEN_TOKENS.bottomExtra,
        }}
      >
        <View style={{ paddingHorizontal: HEADER_TOKENS.padH }}>
          {/* 오른쪽 위 [목록|달력] 캡슐은 스크롤 밖에 떠 있다(아래). 이 줄은 캡슐 높이만큼 비워 둬 첫 줄이 가리지 않는다. */}
          <View style={{ minHeight: VIEW_SWITCH_TOKENS.height, justifyContent: 'center' }}>
            <Text variant={TAB_TITLE_VARIANT} accessibilityRole="header">
              일정
            </Text>
          </View>

          {model ? (
            <Text
              variant="meta"
              plain
              style={{
                marginTop: HEADER_TOKENS.summaryTop,
                fontSize: HEADER_TOKENS.summarySize,
                lineHeight: HEADER_TOKENS.summaryLeading,
                color: colors.fg2,
              }}
            >
              {model.summaryParts.map((part, i) => (
                <Text
                  key={i}
                  variant="meta"
                  plain
                  style={
                    part.emphasis
                      ? {
                          fontSize: HEADER_TOKENS.summarySize,
                          lineHeight: HEADER_TOKENS.summaryLeading,
                          fontWeight: HEADER_TOKENS.summaryEmphasisWeight,
                          color: scheduleColors.ddFg,
                        }
                      : {
                          fontSize: HEADER_TOKENS.summarySize,
                          lineHeight: HEADER_TOKENS.summaryLeading,
                          color: colors.fg2,
                        }
                  }
                >
                  {part.text}
                </Text>
              ))}
            </Text>
          ) : null}

          {demo ? (
            <Text
              variant="meta"
              style={{
                marginTop: HEADER_TOKENS.summaryTop,
                fontSize: HEADER_TOKENS.summarySize,
                lineHeight: HEADER_TOKENS.summaryLeading,
                color: colors.fg2,
              }}
            >
              {DEMO.weekLine}
            </Text>
          ) : null}
        </View>

        <KindChips value={filter} onChange={setFilter} />

        {view === 'calendar' ? (
          calendarModel ? (
            <CalendarView
              model={calendarModel}
              onSelectDay={handleSelectDay}
              onShiftMonth={handleShiftMonth}
              onPressToday={handlePressToday}
              onPressRow={openRow}
              onPressUndated={() => setView('list')}
            />
          ) : null
        ) : model ? (
          model.empty.show ? (
            <ScheduleEmpty empty={model.empty} onShowAll={() => setFilter('all')} />
          ) : (
            <>
              {model.sections.map((section) => (
                <ScheduleSection key={section.key} section={section} onPressRow={openRow} />
              ))}
              <EndedSection
                ended={model.ended}
                expanded={endedOpen}
                onToggle={() => setEndedOpen((v) => !v)}
                onPressRow={openRow}
              />
            </>
          )
        ) : null}

        {model && synced ? (
          <Text
            variant="footnote"
            plain
            style={{
              fontSize: FOOTER_TOKENS.fontSize,
              lineHeight: FOOTER_TOKENS.leading,
              color: colors.fg3,
              paddingTop: FOOTER_TOKENS.padTop,
              paddingHorizontal: FOOTER_TOKENS.padH,
            }}
          >
            {synced}
          </Text>
        ) : null}
      </ScrollView>
      <TopScrim tone="bg" />
      <View
        style={{
          position: 'absolute',
          top: insets.top + SCREEN_TOKENS.padTop,
          right: VIEW_SWITCH_TOKENS.rightOffset,
        }}
      >
        <ViewSwitch value={view} onChange={setView} />
      </View>
    </>
  );
}
