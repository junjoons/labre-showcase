import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import {
  Button,
  Card,
  SectionLabel,
  SourceChip,
  StatusTag,
  TOUCH_MIN,
} from '../../components/display';
import { InlineResponse } from '../../components/display/InlineResponse';
import { useData } from '../../data';
import type { DeadlineItem, Profile, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { addDays, shortDate, weekdayOf } from '../chat/cards/DeadlineCard';
import { ddayLabel } from '../week/ddayLabel';
import { dDay } from '../../../../../packages/shared/src/date/seoul';
import { briefingDdayTone, initialResponses, respond, resultText, undo } from './needsCheck';
import type { NeedsCheckResponses } from './needsCheck';

function dayLabel(ymd: string) {
  return `${shortDate(ymd)}(${weekdayOf(ymd)})`;
}

export function BriefingScreen() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const now = data.now();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [week, setWeek] = useState<WeekView | null>(null);
  const [responses, setResponses] = useState<NeedsCheckResponses>({});

  useEffect(() => {
    let alive = true;
    Promise.all([data.getProfile(), data.getWeek()]).then(([p, w]) => {
      if (!alive) return;
      setProfile(p);
      setWeek(w);
      setResponses(initialResponses(w.needsCheck.map((d) => d.id)));
    });
    return () => {
      alive = false;
    };
  }, [data]);

  const answerNeedsCheck = (id: string, answer: 'yes' | 'no') => {
    setResponses((s) => respond(s, id, answer));
    if (answer === 'no') void data.reportNotApplicable(id, 'not-target');
  };

  const undoNeedsCheck = (id: string) => {
    const prev = responses[id];
    setResponses((s) => undo(s, id));
    if (prev === 'no') void data.undoReport(id);
  };

  const top = week?.deadlines.slice(0, 3) ?? [];
  const count = week?.deadlines.length ?? 0;
  const first = top[0];
  const end = week ? addDays(week.start, 6) : '';

  const row = (d: DeadlineItem, i: number) => {
    const days = dDay(d.ymd, now);
    const label = d.tag === '확인 필요' ? '확인 필요' : d.tag === '선택' ? '선택' : ddayLabel(days);
    const tone = d.tag === '선택' ? 'na' : d.tag === '확인 필요' ? 'check' : briefingDdayTone(days);
    return (
      <Pressable
        key={d.id}
        accessibilityRole="button"
        onPress={() => router.push(`/deadline/${d.id}`)}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center', gap: 4 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text size={13} style={{ color: colors.fg3 }}>{`${i + 1}`}</Text>
          <StatusTag tone={tone}>{label}</StatusTag>
          <SourceChip>{d.source}</SourceChip>
        </View>
        <Text size={16} style={{ fontWeight: '700' }}>
          {d.title}
        </Text>
        <Text
          size={13}
          style={{ color: colors.fg2 }}
        >{`${dayLabel(d.ymd)} ${d.time} · ${d.todo}`}</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20, gap: 16 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="대화로 돌아가기"
        onPress={() => router.back()}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
      >
        <Text style={{ color: colors.accentText }}>✕</Text>
      </Pressable>

      <View style={{ gap: 6 }}>
        <Text size={13} style={{ color: colors.fg3 }}>
          월요일 브리핑
        </Text>
        <Text size={28} style={{ fontWeight: '700' }} accessibilityRole="header">
          {profile && week ? `${profile.name} 님, 이번 주는 마감 ${count}건이에요.` : ' '}
        </Text>
        {first ? (
          <Text size={15} style={{ color: colors.fg2 }}>
            {`${weekdayOf(first.ymd)}요일 ${first.title}부터 챙기면 돼요.`}
          </Text>
        ) : null}
      </View>

      {week ? (
        <>
          <SectionLabel>핵심 3건</SectionLabel>
          <View style={{ gap: 8 }}>{top.map(row)}</View>

          {week.changes.length > 0 ? (
            <>
              <SectionLabel>{`바뀐 것 ${week.changes.length}건`}</SectionLabel>
              {week.changes.map((d) => (
                <Card key={d.id}>
                  <StatusTag tone="changed">변경</StatusTag>
                  <Text size={16} style={{ fontWeight: '700' }}>
                    {d.title}
                  </Text>
                  <Text size={13} style={{ color: colors.fg2 }}>
                    {`${dayLabel(d.ymd)} ${d.time}${d.previous ? ` · 기존 ${shortDate(d.previous)}` : ''}`}
                  </Text>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => Linking.openURL(d.originalUrl)}
                    style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
                  >
                    <Text style={{ color: colors.accentText, fontWeight: '600' }}>원문 보기 ›</Text>
                  </Pressable>
                </Card>
              ))}
            </>
          ) : null}

          {week.needsCheck.length > 0 ? (
            <>
              <SectionLabel>{`확인 필요 ${week.needsCheck.length}건`}</SectionLabel>
              {week.needsCheck.map((d) => (
                <Card key={d.id}>
                  <StatusTag tone="check">확인 필요</StatusTag>
                  <Text size={16} style={{ fontWeight: '700' }}>
                    {d.title}
                  </Text>
                  <Text size={13} style={{ color: colors.fg2 }}>
                    {d.why}
                  </Text>
                  <InlineResponse
                    options={[
                      { label: '해당돼요', onPress: () => answerNeedsCheck(d.id, 'yes') },
                      { label: '해당 안 돼요', onPress: () => answerNeedsCheck(d.id, 'no') },
                    ]}
                    result={resultText(responses[d.id] ?? null)}
                    onUndo={() => undoNeedsCheck(d.id)}
                  />
                </Card>
              ))}
            </>
          ) : null}

          <Button
            variant="secondary"
            title="이번 주 마감 전체 보기"
            onPress={() => router.push('/week')}
          />
        </>
      ) : null}
    </ScrollView>
  );
}
