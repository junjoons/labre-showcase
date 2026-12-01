import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Card } from '../../components/display';
import { useData } from '../../data';
import type { UsageToday } from '../../data';
import { RADIUS, SPACE, Text, useTheme } from '../../theme';
import { usageView } from './sections/usage';

/** 설정 화면에 들어올 때마다 다시 읽는다. undefined는 처음 읽는 중, null은 모름. 다시 읽는 동안은 앞 값을 둔다. */
function useUsageToday(): UsageToday | null | undefined {
  const data = useData();
  const focused = useIsFocused();
  const [usage, setUsage] = useState<UsageToday | null | undefined>(undefined);
  useEffect(() => {
    if (!focused) return;
    let alive = true;
    data.getUsageToday().then(
      (u) => alive && setUsage(u),
      () => alive && setUsage(null),
    );
    return () => {
      alive = false;
    };
  }, [data, focused]);
  return usage;
}

const BLANK = ' ';
/** 시안 사용량 카드: 모서리 26(묶음과 같음), 안쪽 20. */
const CARD = { borderRadius: RADIUS.group, padding: SPACE.xl } as const;

/**
 * 설정 '오늘 사용량' 카드(D-252, 모습은 D-259 시안). 누를 수 없다. 돈 액수와 빨강은 없다.
 * 큰 글자와 줄 오른쪽은 남은 양, 막대는 쓴 만큼 채운다(다 쓰면 꽉 참). 읽는 중에는 같은 높이로 자리를 비운다.
 */
export function UsageCard() {
  const { colors } = useTheme();
  const v = usageView(useUsageToday());
  const gray = { color: colors.fg2 };

  if (v.state === 'unknown') {
    return (
      <Card style={[CARD, { gap: 4 }]}>
        <Text variant="sectionLabel" style={gray}>
          오늘 사용량
        </Text>
        <Text variant="subhead" style={gray}>
          {v.note}
        </Text>
      </Card>
    );
  }

  const ready = v.state === 'ready';
  const percent = ready ? v.percent : 0;
  const rows = ready ? v.rows : [0, 1, 2].map(() => ({ label: BLANK, value: BLANK, sub: BLANK }));
  return (
    <Card style={CARD}>
      <Text variant="sectionLabel" style={gray}>
        오늘 사용량
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 4,
        }}
      >
        <Text variant="title1" plain style={{ flexShrink: 1 }}>
          {ready ? v.headline : BLANK}
        </Text>
        {ready && v.used ? (
          <Text variant="meta" style={gray}>
            {v.used}
          </Text>
        ) : null}
      </View>
      {/* 막대 8: 쓴 퍼센트만큼 강조색으로 채운다. 읽는 중에는 빈 트랙만 둔다. */}
      <View
        accessible={ready}
        accessibilityRole="progressbar"
        accessibilityLabel="오늘 쓴 AI 사용량"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: colors.fill,
          marginTop: 14,
          marginBottom: 10,
          overflow: 'hidden',
        }}
      >
        {ready ? (
          <View
            style={{
              width: `${percent}%`,
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.accent,
            }}
          />
        ) : null}
      </View>
      <Text variant="footnote" style={gray}>
        {ready ? v.note : BLANK}
      </Text>
      <View
        style={{
          gap: 14,
          marginTop: 18,
          paddingTop: 16,
          borderTopWidth: 1,
          borderTopColor: colors.sep,
        }}
      >
        {rows.map((r, i) => (
          <View
            key={i}
            accessible
            accessibilityLabel={ready ? `${r.label}, ${r.value}, ${r.sub}` : undefined}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="subhead">{r.label}</Text>
              <Text variant="footnote" style={gray}>
                {r.sub}
              </Text>
            </View>
            <Text variant="statusLine" plain style={{ fontWeight: '600' }}>
              {r.value}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
