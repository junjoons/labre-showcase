import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, SectionLabel, TOUCH_MIN } from '../../../components/display';
import { useData } from '../../../data';
import type { WeekView } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { addDays, shortDate, weekdayOf } from './DeadlineCard';

export function BriefingCard() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [week, setWeek] = useState<WeekView | null>(null);

  useEffect(() => {
    let alive = true;
    data.getWeek().then((w) => {
      if (alive) setWeek(w);
    });
    return () => {
      alive = false;
    };
  }, [data]);

  if (!week) return null;

  const rows = week.deadlines.filter((d) => d.tag !== '선택');
  const optional = week.deadlines.filter((d) => d.tag === '선택');
  const first = optional[0];
  const end = addDays(week.start, 6);

  return (
    <Card>
      <Text size={13} style={{ color: colors.fg2, fontWeight: '600' }}>
        월요일 브리핑
      </Text>
      <Text size={12} style={{ color: colors.fg3, marginTop: 2 }}>
        {`${shortDate(week.start)} – ${shortDate(end)}`}
      </Text>
      <SectionLabel>{`이번 주 마감 ${rows.length}건`}</SectionLabel>
      <View style={{ gap: 8 }}>
        {rows.map((d) => (
          <View key={d.id} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 84 }}>
              <Text size={13} style={{ fontWeight: '600' }}>
                {`${shortDate(d.ymd)}(${weekdayOf(d.ymd)})`}
              </Text>
              <Text size={12} style={{ color: colors.fg2 }}>
                {d.time}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text size={14}>{d.title}</Text>
              <Text size={12} style={{ color: colors.fg3 }}>
                {d.source}
              </Text>
            </View>
          </View>
        ))}
      </View>
      {first ? (
        <Text size={12} style={{ color: colors.fg2, marginTop: 8 }}>
          {`선택 일정 ${optional.length}건 · ${first.title} ${shortDate(first.ymd)}(${weekdayOf(first.ymd)})`}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/briefing')}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center', marginTop: 4 }}
      >
        <Text style={{ color: colors.accentText, fontWeight: '600' }}>브리핑 전체 보기 ›</Text>
      </Pressable>
    </Card>
  );
}
