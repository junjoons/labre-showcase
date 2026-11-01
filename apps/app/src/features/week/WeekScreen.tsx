import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Card, SectionLabel, TOUCH_MIN } from '../../components/display';
import { useData } from '../../data';
import type { DeadlineItem, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { addDays } from '../chat/cards/DeadlineCard';
import { dDay, formatDay } from '../../../../../packages/shared/src/date/seoul';
import { DeadlineRow } from './DeadlineRow';
import { WeekEmpty } from './WeekEmpty';
import { NextWeekFooter } from './NextWeek';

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
  const now = new Date();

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
  const remaining = week ? week.deadlines.length + week.changes.length + week.needsCheck.length : 0;

  const byDay = new Map<string, DeadlineItem[]>();
  for (const d of week?.deadlines ?? []) byDay.set(d.ymd, [...(byDay.get(d.ymd) ?? []), d]);

  const row = (d: DeadlineItem) => (
    <DeadlineRow key={d.id} item={d} days={dDay(d.ymd, now)} onPress={() => open(d.id)} />
  );

  const sub = week
    ? `${range(week.start)} · ${
        seg === 'next'
          ? `마감 ${remaining}건`
          : remaining
            ? `남은 마감 ${remaining}건`
            : '남은 마감 없음'
      }`
    : '';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20, gap: 16 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="대화로"
        onPress={() => router.back()}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
      >
        <Text style={{ color: colors.accentText }}>‹</Text>
      </Pressable>
      <View style={{ gap: 4 }}>
        <Text size={34} style={{ fontWeight: '700' }} accessibilityRole="header">
          {seg === 'this' ? '이번 주' : '다음 주'}
        </Text>
        <Text size={15} style={{ color: colors.fg2 }}>
          {sub}
        </Text>
      </View>
      <View
        style={{ flexDirection: 'row', backgroundColor: colors.fill, borderRadius: 12, padding: 2 }}
      >
        {(['this', 'next'] as const).map((s) => (
          <Pressable
            key={s}
            accessibilityRole="tab"
            accessibilityState={{ selected: seg === s }}
            onPress={() => setSeg(s)}
            style={{
              flex: 1,
              minHeight: TOUCH_MIN - 8,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 10,
              backgroundColor: seg === s ? colors.surface : 'transparent',
            }}
          >
            <Text style={{ fontWeight: '600' }}>{s === 'this' ? '이번 주' : '다음 주'}</Text>
          </Pressable>
        ))}
      </View>

      {week && remaining === 0 && seg === 'this' ? (
        <WeekEmpty onPreviewNext={() => setSeg('next')} />
      ) : null}

      {week && seg === 'this' && week.changes.length + week.needsCheck.length > 0 ? (
        <View>
          <SectionLabel>바뀐 것 · 확인 필요</SectionLabel>
          <Card>{[...week.changes, ...week.needsCheck].map(row)}</Card>
        </View>
      ) : null}

      {[...byDay.entries()].map(([ymd, items]) => (
        <View key={ymd}>
          <SectionLabel>
            {formatDay(ymd, now, 'default').replace(/^(\d+)\/(\d+)\((.)\)$/, '$1월 $2일 $3요일')}
          </SectionLabel>
          <Card>{items.map(row)}</Card>
        </View>
      ))}

      {week && remaining > 0 ? (
        seg === 'this' ? (
          <Text size={12} style={{ color: colors.fg3 }}>
            HY-ON 캘린더 · 학과 공지 · 학사 공지에서 가져옴 · 오늘 06:00 확인
          </Text>
        ) : (
          <NextWeekFooter />
        )
      ) : null}
    </ScrollView>
  );
}
