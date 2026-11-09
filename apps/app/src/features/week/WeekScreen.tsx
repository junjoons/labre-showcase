import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { Card, SectionLabel } from '../../components/display';
import { Segment } from '../../components/input';
import { useData, useSyncLabel } from '../../data';
import type { DeadlineItem, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { addDays } from '../chat/cards/DeadlineCard';
import { dDay, formatDay } from '../../../../../packages/shared/src/date/seoul';
import { DeadlineRow } from './DeadlineRow';
import { summarize } from './remaining';
import { WeekEmpty } from './WeekEmpty';
import { NextWeekFooter } from './NextWeek';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';

type Seg = 'this' | 'next';

function range(start: string) {
  const [, m1, d1] = start.split('-').map(Number);
  const [, m2, d2] = addDays(start, 6).split('-').map(Number);
  return m1 === m2 ? `${m1}월 ${d1}일 – ${d2}일` : `${m1}월 ${d1}일 – ${m2}월 ${d2}일`;
}

export function WeekScreen() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [seg, setSeg] = useState<Seg>('this');
  const [week, setWeek] = useState<WeekView | null>(null);
  const now = data.now();
  const synced = useSyncLabel();

  useEffect(() => {
    let alive = true;
    setWeek(null);
    const load = async () => {
      const cur = await data.getWeek();
      return seg === 'this' ? cur : data.getWeek(addDays(cur.start, 7));
    };
    load().then((w) => alive && setWeek(w));
    return () => {
      alive = false;
    };
  }, [data, seg]);

  const open = (id: string) => router.push(`/deadline/${id}`);
  const all = week ? [...week.deadlines, ...week.changes, ...week.needsCheck] : [];
  // 남은 마감은 지금 이후 마감만(채팅 헤더와 같은 함수). 지난 마감 행은 목록에 그대로 둔다.
  const remaining = summarize(all, now).remaining;

  const byDay = new Map<string, DeadlineItem[]>();
  for (const d of week?.deadlines ?? []) byDay.set(d.ymd, [...(byDay.get(d.ymd) ?? []), d]);

  const rows = (items: DeadlineItem[]) =>
    items.map((d, i) => (
      <Fragment key={d.id}>
        {i > 0 ? <View style={{ height: 1, backgroundColor: colors.sep }} /> : null}
        <DeadlineRow item={d} days={dDay(d.ymd, now)} now={now} onPress={() => open(d.id)} />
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

  return (
    <Screen tone="grouped">
      <ScreenHeader label="대화로" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 32, gap: 22 }}
      >
        <View style={{ gap: 4, paddingHorizontal: 16 }}>
          <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
            {seg === 'this' ? '이번 주' : '다음 주'}
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {sub}
          </Text>
        </View>
        <View style={{ marginHorizontal: 16 }}>
          <Segment
            label="기간"
            options={['이번 주', '다음 주']}
            value={seg === 'this' ? 0 : 1}
            onChange={(i) => setSeg(i === 0 ? 'this' : 'next')}
          />
        </View>

        {week && all.length === 0 && seg === 'this' ? (
          <WeekEmpty onPreviewNext={() => setSeg('next')} />
        ) : null}

        {week && seg === 'this' && week.changes.length + week.needsCheck.length > 0 ? (
          <View>
            <SectionLabel>바뀐 것 · 확인 필요</SectionLabel>
            <Card>{rows([...week.changes, ...week.needsCheck])}</Card>
          </View>
        ) : null}

        {[...byDay.entries()].map(([ymd, items]) => (
          <View key={ymd}>
            <SectionLabel>
              {formatDay(ymd, now, 'default').replace(/^(\d+)\/(\d+)\((.)\)$/, '$1월 $2일 $3요일')}
            </SectionLabel>
            <Card>{rows(items)}</Card>
          </View>
        ))}

        {week && seg === 'this' && synced ? (
          <Text variant="footnote" style={{ color: colors.fg3, paddingHorizontal: 16 }}>
            {synced}
          </Text>
        ) : null}
        {week && seg === 'next' && all.length > 0 ? <NextWeekFooter /> : null}
      </ScrollView>
    </Screen>
  );
}
