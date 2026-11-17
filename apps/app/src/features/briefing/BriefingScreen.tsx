import { useRouter } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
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
import { useData, useSyncLabel } from '../../data';
import type { DeadlineItem, Profile, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { addDays, shortDate, weekdayOf } from '../chat/cards/DeadlineCard';
import { ddayLabel } from '../week/ddayLabel';
import { todoWithoutTitle } from '../week/deadlineSub';
import { dDay } from '../../../../../packages/shared/src/date/seoul';
import { briefingHeadline, briefingLabel } from './briefingModel';
import { isRemaining } from '../week/remaining';
import { briefingDdayTone, initialResponses, respond, resultText, undo } from './needsCheck';
import type { NeedsCheckResponses } from './needsCheck';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';

function dayLabel(ymd: string) {
  return `${shortDate(ymd)}(${weekdayOf(ymd)})`;
}

export function BriefingScreen() {
  const { colors } = useTheme();
  const data = useData();
  const synced = useSyncLabel();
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

  // 지난 마감은 브리핑 제목·핵심 목록에서 뺀다(/week 남은 마감과 같은 기준).
  const upcoming = week?.deadlines.filter((d) => isRemaining(d, now)) ?? [];
  const top = upcoming.slice(0, 3);
  const count = upcoming.length;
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
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center', gap: 4, paddingVertical: 10 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text variant="subhead" style={{ color: colors.fg3 }}>{`${i + 1}`}</Text>
          <StatusTag tone={tone}>{label}</StatusTag>
          <SourceChip>{d.source}</SourceChip>
        </View>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {d.title}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {[
            d.timeUnknown ? dayLabel(d.ymd) : `${dayLabel(d.ymd)} ${d.time}`,
            todoWithoutTitle(d.todo, d.title),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </Pressable>
    );
  };

  return (
    <Screen tone="grouped">
      <ScreenHeader kind="close" label="대화로 돌아가기" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 32, gap: 22 }}
      >
        <View style={{ gap: 6, paddingHorizontal: 16 }}>
          <Text variant="footnote" style={{ color: colors.fg3 }}>
            {briefingLabel(now)}
          </Text>
          <Text variant="title1" style={{ fontWeight: '700' }} accessibilityRole="header">
            {profile && week ? briefingHeadline(profile.name, count) : ' '}
          </Text>
          {first ? (
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              {`${weekdayOf(first.ymd)}요일 ${first.title}부터 챙기면 돼요.`}
            </Text>
          ) : null}
        </View>

        {week ? (
          <>
            {top.length > 0 ? (
              <View>
                <SectionLabel>핵심 3건</SectionLabel>
                <Card>
                  {top.map((d, i) => (
                    <Fragment key={d.id}>
                      {i > 0 ? <View style={{ height: 1, backgroundColor: colors.sep }} /> : null}
                      {row(d, i)}
                    </Fragment>
                  ))}
                </Card>
              </View>
            ) : null}

            {week.changes.length > 0 ? (
              <View style={{ gap: 12 }}>
                <SectionLabel>{`바뀐 것 ${week.changes.length}건`}</SectionLabel>
                {week.changes.map((d) => (
                  <Card key={d.id} style={{ gap: 4, alignItems: 'flex-start' }}>
                    <StatusTag tone="changed">변경</StatusTag>
                    <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
                      {d.title}
                    </Text>
                    <Text variant="subhead" style={{ color: colors.fg2 }}>
                      {`${d.timeUnknown ? dayLabel(d.ymd) : `${dayLabel(d.ymd)} ${d.time}`}${d.previous ? ` · 기존 ${shortDate(d.previous)}` : ''}`}
                    </Text>
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => Linking.openURL(d.originalUrl)}
                      style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
                    >
                      <Text style={{ color: colors.accentText, fontWeight: '600' }}>
                        원문 보기 ›
                      </Text>
                    </Pressable>
                  </Card>
                ))}
              </View>
            ) : null}

            {week.needsCheck.length > 0 ? (
              <View style={{ gap: 12 }}>
                <SectionLabel>{`확인 필요 ${week.needsCheck.length}건`}</SectionLabel>
                {week.needsCheck.map((d) => (
                  <Card key={d.id} style={{ gap: 4, alignItems: 'flex-start' }}>
                    <StatusTag tone="check">확인 필요</StatusTag>
                    <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
                      {d.title}
                    </Text>
                    <Text variant="subhead" style={{ color: colors.fg2 }}>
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
              </View>
            ) : null}

            <Button
              variant="secondary"
              title="이번 주 마감 전체 보기"
              onPress={() => router.dismissTo('/week')}
            />
            <View style={{ gap: 4, paddingHorizontal: 16 }}>
              <Text variant="footnote" style={{ color: colors.fg3 }}>
                푸시는 주 5건까지만 보내요
              </Text>
              {synced ? (
                <Text variant="footnote" style={{ color: colors.fg3 }}>
                  {synced}
                </Text>
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
