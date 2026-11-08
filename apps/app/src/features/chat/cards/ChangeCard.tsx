import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Card, SourceChip, StatusTag } from '../../../components/display';
import { InlineResponse } from '../../../components/display/InlineResponse';
import { useData } from '../../../data';
import type { OralDecision, OralNotice } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { shortDate, weekdayOf } from './DeadlineCard';

const md = (ymd: string) => `${shortDate(ymd)}(${weekdayOf(ymd)})`;

export function ChangeCard() {
  const { colors } = useTheme();
  const data = useData();
  const [notice, setNotice] = useState<OralNotice | null>(null);

  useEffect(() => {
    let alive = true;
    data.getOralNotices().then((n) => {
      if (alive) setNotice(n[0] ?? null);
    });
    return () => {
      alive = false;
    };
  }, [data]);

  if (!notice) return null;

  const decide = async (d: OralDecision | undefined) => {
    if (d) await data.decideOralNotice(notice.id, d);
    else await data.undoOralDecision(notice.id);
    setNotice({ ...notice, decision: d });
  };

  const result =
    notice.decision === 'register'
      ? `${md(notice.newYmd)}로 바꿨어요`
      : notice.decision === 'ignore'
        ? `기존 ${md(notice.previousYmd)} 일정을 유지해요`
        : null;

  return (
    <Card kind="chat">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <StatusTag tone="changed">변경</StatusTag>
        <SourceChip>구두 공지</SourceChip>
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {`${notice.title} → ${md(notice.newYmd)}`}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {`기존 ${md(notice.previousYmd)} · 교수님 수업 중 공지`}
      </Text>
      <Text variant="subhead" style={{ marginTop: 8 }}>{`들은 문장 “${notice.quote}”`}</Text>
      <InlineResponse
        options={[
          { label: '일정 바꾸기', onPress: () => decide('register') },
          { label: '무시', onPress: () => decide('ignore') },
        ]}
        result={result}
        onUndo={() => decide(undefined)}
      />
    </Card>
  );
}
