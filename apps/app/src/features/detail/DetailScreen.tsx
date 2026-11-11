import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linking, Pressable, ScrollView, Settings, View } from 'react-native';
import { Button, Card, SectionLabel, StatusTag, TOUCH_MIN } from '../../components/display';
import type { TagTone } from '../../components/display';
import { BottomSheet, ConfidenceMeter } from '../../components/input';
import { useData } from '../../data';
import type { DeadlineItem, ReportReason } from '../../data';
import { Text, useTheme } from '../../theme';
import { ddayLabel } from '../week/ddayLabel';
import { dDay } from '../../../../../packages/shared/src/date/seoul';
import {
  ctaLabel,
  detailSub,
  isCheck,
  linkLabel,
  reasonOptions,
  splitMark,
  whenLabel,
  whyLabel,
} from './detailModel';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면을 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// QA 빌드 전용: launch arg -qaSheet report 는 신고 시트를 연 상태로 시작한다(시트 캡처용).
const QA_SHEET_OPEN = process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaSheet') === 'report';

function Field({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        gap: 2,
        paddingVertical: 10,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.sep,
      }}
    >
      <Text variant="footnote" style={{ color: colors.fg2 }}>
        {label}
      </Text>
      <Text variant="body">{value}</Text>
    </View>
  );
}

export function DetailScreen() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<DeadlineItem | null>(null);
  const [sheet, setSheet] = useState(QA_SHEET_OPEN);
  const now = data.now();

  useEffect(() => {
    let alive = true;
    data.getDeadline(id).then((d) => alive && setItem(d));
    return () => {
      alive = false;
    };
  }, [data, id]);

  if (!item) return <Screen tone="grouped">{null}</Screen>;

  const check = isCheck(item);
  const why = whyLabel(item);
  const reported = !!item.reported;
  const days = dDay(item.ymd, now);
  const tagMain: { tone: TagTone; label: string } = reported
    ? { tone: 'na', label: '해당 안 됨' }
    : check
      ? { tone: 'check', label: '확인 필요' }
      : { tone: days === 1 || days === 2 ? 'dday' : 'fill', label: ddayLabel(days) };
  const [pre, mark, post] = splitMark(item.quote ?? '', item.quoteMark);

  const report = async (reason: ReportReason) => {
    await data.reportNotApplicable(item.id, reason);
    setItem(await data.getDeadline(item.id));
    setSheet(false);
  };
  const undo = async () => {
    await data.undoReport(item.id);
    setItem(await data.getDeadline(item.id));
  };

  return (
    <Screen tone="grouped" bottom={false}>
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: 24, gap: 16 }}
      >
        {reported ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 18,
              padding: 12,
              backgroundColor: colors.accentSoft,
            }}
          >
            <Text variant="subhead" style={{ flex: 1 }}>
              신고했어요. 목록에서 뺐고, 운영자가 원문을 다시 확인할게요.
            </Text>
            <Button variant="ghost" title="되돌리기" onPress={undo} />
          </View>
        ) : null}

        <View style={{ gap: 16, opacity: reported ? 0.45 : 1 }}>
          <Text variant="title1" accessibilityRole="header">
            {item.title}
          </Text>
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text variant="dateline" style={{ flexShrink: 1 }}>
                {whenLabel(item, now, false)}
              </Text>
              <StatusTag tone={tagMain.tone}>{tagMain.label}</StatusTag>
            </View>
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              {detailSub(item)}
            </Text>
          </View>

          <Card style={{ borderRadius: 26 }}>
            <Field label="할 일" value={item.todo} last={!why && !item.target} />
            {why ? <Field label="왜 나한테 왔나요" value={why} last={!item.target} /> : null}
            {item.target ? <Field label="대상 조건" value={item.target} last /> : null}
          </Card>

          {item.quote ? (
            <View>
              <SectionLabel>원문 문장</SectionLabel>
              <Card style={{ gap: 6, borderRadius: 26 }}>
                <Text variant="body">
                  {'“'}
                  {pre}
                  {mark ? (
                    <Text
                      variant="body"
                      style={{ backgroundColor: colors.chkBg, color: colors.chkFg }}
                    >
                      {mark}
                    </Text>
                  ) : null}
                  {post}
                  {'”'}
                </Text>
                {item.sourceLine ? (
                  <Text variant="footnote" style={{ color: colors.fg2 }}>
                    {item.sourceLine}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="link"
                  onPress={() => Linking.openURL(item.originalUrl)}
                  style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
                >
                  <Text variant="body" style={{ color: colors.accentText, fontWeight: '600' }}>
                    {linkLabel(item)}
                  </Text>
                </Pressable>
              </Card>
            </View>
          ) : null}

          <View>
            <SectionLabel>확신도</SectionLabel>
            <Card style={{ gap: 6, paddingVertical: 14, borderRadius: 26 }}>
              <ConfidenceMeter score={item.confidence} precise />
              {item.confidenceNote ? (
                <Text variant="footnote" style={{ color: colors.fg2 }}>
                  {item.confidenceNote}
                </Text>
              ) : null}
            </Card>
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12 + insets.bottom,
          gap: 8,
          borderTopWidth: 1,
          borderTopColor: colors.sep,
          backgroundColor: colors.bg,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => Linking.openURL(item.originalUrl)}
          style={{
            height: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
          }}
        >
          <Text variant="headline" style={{ color: colors.accentFg, fontWeight: '600' }}>
            {ctaLabel(item)}
          </Text>
        </Pressable>
        {reported ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSheet(true)}
            style={{
              minHeight: TOUCH_MIN,
              borderRadius: 22,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.fill,
            }}
          >
            <Icon name="flag" size={16} color={colors.fg} />
            <Text variant="body" style={{ fontWeight: '600' }}>
              나한테 해당 안 됨
            </Text>
          </Pressable>
        )}
      </View>

      <BottomSheet
        visible={sheet}
        title="어떤 점이 안 맞나요?"
        actionLabel="취소"
        onAction={() => setSheet(false)}
      >
        <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
          알려주시면 비슷한 공지를 다음부터 빼 드릴게요.
        </Text>
        {reasonOptions(check).map((o) => (
          <Pressable
            key={o.reason}
            accessibilityRole="button"
            onPress={() => report(o.reason)}
            style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
          >
            <Text variant="body">{o.label}</Text>
          </Pressable>
        ))}
      </BottomSheet>
    </Screen>
  );
}
