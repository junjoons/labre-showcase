import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Card, SourceChip, StatusTag, TOUCH_MIN } from '../../../components/display';
import { useData } from '../../../data';
import type { DeadlineItem } from '../../../data';
import { Text, useTheme } from '../../../theme';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 날짜 문자열(YYYY-MM-DD)의 요일. 기기 시간대와 무관하게 UTC로 계산한다. */
export function weekdayOf(ymd: string): string {
  return WEEKDAYS[new Date(`${ymd}T00:00:00Z`).getUTCDay()] ?? '';
}

/** YYYY-MM-DD → "3/5" */
export function shortDate(ymd: string): string {
  const [, m, d] = ymd.split('-');
  return `${Number(m)}/${Number(d)}`;
}

/** YYYY-MM-DD에 n일을 더한 YYYY-MM-DD. */
export function addDays(ymd: string, n: number): string {
  const t = new Date(`${ymd}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export function DeadlineCard() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [item, setItem] = useState<DeadlineItem | null>(null);

  useEffect(() => {
    let alive = true;
    data.getWeek().then((w) => {
      if (!alive) return;
      setItem(w.deadlines.find((d) => d.tag === 'D-1') ?? null);
    });
    return () => {
      alive = false;
    };
  }, [data]);

  if (!item) return null;

  return (
    <Card kind="chat">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <StatusTag tone="dday">D-1</StatusTag>
        <SourceChip>{item.source}</SourceChip>
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {item.title}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {`내일(${weekdayOf(item.ymd)}) ${item.time}까지 · ${item.todo}`}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(item.originalUrl)}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>
            {`${item.source}에서 보기 ›`}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(`/deadline/${item.id}`)}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>자세히</Text>
        </Pressable>
      </View>
    </Card>
  );
}
