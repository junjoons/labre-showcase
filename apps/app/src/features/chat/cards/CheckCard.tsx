import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, SourceChip, StatusTag, TOUCH_MIN } from '../../../components/display';
import { InlineResponse } from '../../../components/display/InlineResponse';
import { useData } from '../../../data';
import type { DeadlineItem } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { shortDate, weekdayOf } from './DeadlineCard';

type Answer = 'yes' | 'no' | null;

export function CheckCard() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [item, setItem] = useState<DeadlineItem | null>(null);
  const [answer, setAnswer] = useState<Answer>(null);

  useEffect(() => {
    let alive = true;
    // 신고하면 getWeek에서 빠지므로 id로 직접 조회해 카드를 유지한다.
    data.getDeadline('dl-scholarship').then((d) => {
      if (!alive || !d) return;
      setItem(d);
      setAnswer(d.reported ? 'no' : null);
    });
    return () => {
      alive = false;
    };
  }, [data]);

  if (!item) return null;

  const respond = async (a: Answer) => {
    if (a === 'no') await data.reportNotApplicable(item.id, 'not-target');
    else if (answer === 'no') await data.undoReport(item.id);
    setAnswer(a);
  };

  const result =
    answer === 'yes'
      ? '마감 목록에 넣었어요'
      : answer === 'no'
        ? '앞으로 비슷한 장학 공지는 빼 드릴게요'
        : null;

  return (
    <Card kind="chat">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <StatusTag tone="check">확인 필요</StatusTag>
        <SourceChip>{item.source}</SourceChip>
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {item.title}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {`${shortDate(item.ymd)}(${weekdayOf(item.ymd)}) ${item.time}까지 · 대상이 3학년 이상일 수 있어요`}
      </Text>
      <Text variant="subhead" style={{ marginTop: 8 }}>
        공지에 ‘재학생’과 ‘3학년 이상’이 함께 적혀 있어요. 알려주시면 다음부터 맞춰 드릴게요.
      </Text>
      <InlineResponse
        options={[
          { label: '해당돼요', onPress: () => respond('yes') },
          { label: '해당 안 돼요', onPress: () => respond('no') },
        ]}
        result={result}
        onUndo={() => respond(null)}
      />
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push(`/deadline/${item.id}?mode=check`)}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
      >
        <Text style={{ color: colors.accentText, fontWeight: '600' }}>원문 보기 ›</Text>
      </Pressable>
    </Card>
  );
}
