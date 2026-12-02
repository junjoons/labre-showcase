import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Fragment } from 'react';
import { ScrollView, Settings, View } from 'react-native';
import { Card, SectionLabel, TAB_TITLE_VARIANT } from '../../components/display';
import { Segment } from '../../components/input';
import { useData, useDemo, useSyncLabel } from '../../data';
import { DEMO } from '../onboarding/demo';
import type { DeadlineItem, WeekReminder, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { addDays } from '../chat/cards/DeadlineCard';
import { formatDay } from '../../../../../packages/shared/src/date/seoul';
import { TopScrim } from '../../components/TopScrim';
import { DeadlineRow } from './DeadlineRow';
import { ReminderRow } from './ReminderRow';
import { summarize } from './remaining';
import { WeekEmpty } from './WeekEmpty';
import { NextWeekFooter } from './NextWeek';
import { buildWeekDays, isWeekEmpty, type WeekEntry } from './weekModel';

type Seg = 'this' | 'next';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면을 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// QA 빌드 전용: launch arg -qaWeekSeg next 는 다음 주 칸으로 시작한다(캡처용).
const QA_NEXT = process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaWeekSeg') === 'next';

function range(start: string) {
  const [, m1, d1] = start.split('-').map(Number);
  const [, m2, d2] = addDays(start, 6).split('-').map(Number);
  return m1 === m2 ? `${m1}월 ${d1}일 – ${d2}일` : `${m1}월 ${d1}일 – ${m2}월 ${d2}일`;
}

export function WeekScreen() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [seg, setSeg] = useState<Seg>(QA_NEXT ? 'next' : 'this');
  const [week, setWeek] = useState<WeekView | null>(null);
  const [reminders, setReminders] = useState<WeekReminder[]>([]);
  const now = data.now();
  const synced = useSyncLabel();
  const demo = useDemo();

  useEffect(() => {
    let alive = true;
    setWeek(null);
    setReminders([]);
    const load = async () => {
      const cur = await data.getWeek();
      const targetStart = seg === 'this' ? cur.start : addDays(cur.start, 7);
      const [w, rem] = await Promise.all([
        seg === 'this' ? Promise.resolve(cur) : data.getWeek(targetStart),
        Promise.resolve()
          .then(() => data.getWeekReminders(targetStart))
          .catch(() => [] as WeekReminder[]),
      ]);
      return { w, rem };
    };
    load().then(({ w, rem }) => {
      if (!alive) return;
      setWeek(w);
      setReminders(rem);
    });
    return () => {
      alive = false;
    };
  }, [data, seg]);

  const open = (id: string) => router.push(`/deadline/${id}`);
  const openRoutines = () => router.push('/settings/routines');
  const all = week ? [...week.deadlines, ...week.changes, ...week.needsCheck] : [];
  // 남은 마감은 지금 이후 마감만(채팅 헤더와 같은 함수). 지난 마감 행은 목록에 그대로 둔다.
  const remaining = summarize(all, now).remaining;

  const days = buildWeekDays(week?.deadlines ?? [], reminders);

  const rows = (items: DeadlineItem[]) =>
    items.map((d, i) => (
      <Fragment key={d.id}>
        {i > 0 ? <View style={{ height: 1, backgroundColor: colors.sep }} /> : null}
        <DeadlineRow item={d} now={now} onPress={() => open(d.id)} />
      </Fragment>
    ));

  const entryRows = (entries: WeekEntry[]) =>
    entries.map((e, i) => (
      <Fragment key={`${e.kind}:${e.item.id}`}>
        {i > 0 ? <View style={{ height: 1, backgroundColor: colors.sep }} /> : null}
        {e.kind === 'deadline' ? (
          <DeadlineRow item={e.item} now={now} onPress={() => open(e.item.id)} />
        ) : (
          <ReminderRow reminder={e.item} onPress={openRoutines} />
        )}
      </Fragment>
    ));

  const sub = week
    ? `${range(week.start)} · ${
        seg === 'next'
          ? `마감 ${all.length}건`
          : remaining
            ? `남은 마감 ${remaining}건`
            : '남은 마감 없음'
      }`
    : '';

  // 스크롤 뷰가 화면 바로 아래 첫 자식이어야 iOS 26 탭 바가 스크롤에 따라 줄어든다. 안전 영역과 탭 바 높이는 시스템이 안쪽 여백으로 처리한다.
  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.grouped }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 32, gap: 22 }}
      >
        <View style={{ gap: 4, paddingHorizontal: 16 }}>
          <Text variant={TAB_TITLE_VARIANT} accessibilityRole="header">
            {seg === 'this' ? '이번 주' : '다음 주'}
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {sub}
          </Text>
          {demo ? (
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              {DEMO.weekLine}
            </Text>
          ) : null}
        </View>
        <View style={{ marginHorizontal: 16 }}>
          <Segment
            label="기간"
            options={['이번 주', '다음 주']}
            value={seg === 'this' ? 0 : 1}
            onChange={(i) => setSeg(i === 0 ? 'this' : 'next')}
          />
        </View>

        {week && seg === 'this' && isWeekEmpty(week, reminders) ? (
          <WeekEmpty onPreviewNext={() => setSeg('next')} />
        ) : null}

        {week && week.changes.length + week.needsCheck.length > 0 ? (
          <View>
            <SectionLabel>바뀐 것 · 확인 필요</SectionLabel>
            <Card style={{ borderRadius: 26 }}>{rows([...week.changes, ...week.needsCheck])}</Card>
          </View>
        ) : null}

        {days.map(({ ymd, entries }) => (
          <View key={ymd}>
            <SectionLabel>
              {formatDay(ymd, now, 'default').replace(/^(\d+)\/(\d+)\((.)\)$/, '$1월 $2일 $3요일')}
            </SectionLabel>
            <Card style={{ borderRadius: 26 }}>{entryRows(entries)}</Card>
          </View>
        ))}

        {week && seg === 'this' && synced ? (
          <Text variant="footnote" style={{ color: colors.fg3, paddingHorizontal: 16 }}>
            {synced}
          </Text>
        ) : null}
        {week && seg === 'next' && all.length > 0 ? <NextWeekFooter /> : null}
      </ScrollView>
      <TopScrim tone="grouped" />
    </>
  );
}
