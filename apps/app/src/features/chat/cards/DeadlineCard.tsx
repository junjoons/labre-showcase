import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { Card, SourceChip, StatusTag, TOUCH_MIN } from '../../../components/display';
import { useData } from '../../../data';
import type { DeadlineItem } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { deadlineColumn, deadlineColumnWidth } from './deadlineColumn';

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

/** 오른쪽 고정 폭 열: 시각 + D-day 칩을 한 줄에(줄바꿈 금지). 고정폭 숫자(tabular-nums)는 이 열의 시각에만. */
export function DeadlineColumn({
  ymd,
  time,
  timeUnknown,
  now,
  col: given,
}: {
  ymd: string;
  time: string;
  /** 시각을 말하지 않은 구두 마감이면 시각 없이 D-day 칩만 */
  timeUnknown?: boolean;
  now: Date;
  /** 칩을 바꿔 쓰는 행(변경·확인 필요·선택)이 미리 계산한 열 */
  col?: ReturnType<typeof deadlineColumn>;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const col = given ?? deadlineColumn({ ymd, time, timeUnknown }, now);
  return (
    <View
      style={{
        width: deadlineColumnWidth(fontScale),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 8,
      }}
    >
      {col.time ? (
        <Text variant="meta" tabular numberOfLines={1} style={{ color: colors.fg2 }}>
          {col.time}
        </Text>
      ) : null}
      <StatusTag tone={col.chip.tone}>{col.chip.label}</StatusTag>
    </View>
  );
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
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <SourceChip>{item.source}</SourceChip>
        <DeadlineColumn
          ymd={item.ymd}
          time={item.time}
          timeUnknown={item.timeUnknown}
          now={data.now()}
        />
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {item.title}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {`${shortDate(item.ymd)}(${weekdayOf(item.ymd)}) · ${item.todo}`}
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
