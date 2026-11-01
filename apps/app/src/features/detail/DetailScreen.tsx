import { useLocalSearchParams, useRouter } from 'expo-router';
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
import type { TagTone } from '../../components/display';
import { BottomSheet, ConfidenceMeter } from '../../components/input';
import { levelWord } from '../../components/input/meter';
import { useData } from '../../data';
import type { DeadlineItem, ReportReason } from '../../data';
import { Text, useTheme } from '../../theme';
import { dDay } from '../../../../../packages/shared/src/date/seoul';
import { ctaLabel, isCheck, linkLabel, reasonOptions, splitMark, whenLabel } from './detailModel';

function Field({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 2, paddingVertical: 6 }}>
      <Text size={13} style={{ color: colors.fg2 }}>
        {label}
      </Text>
      <Text>{value}</Text>
    </View>
  );
}

export function DetailScreen() {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<DeadlineItem | null>(null);
  const [sheet, setSheet] = useState(false);
  const now = new Date();

  useEffect(() => {
    let alive = true;
    data.getDeadline(id).then((d) => alive && setItem(d));
    return () => {
      alive = false;
    };
  }, [data, id]);

  if (!item) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const check = isCheck(item);
  const reported = !!item.reported;
  const days = dDay(item.ymd, now);
  const tagMain: { tone: TagTone; label: string } = reported
    ? { tone: 'na', label: '해당 안 됨' }
    : check
      ? { tone: 'check', label: '확인 필요' }
      : { tone: days === 1 || days === 2 ? 'dday' : 'fill', label: `D-${days}` };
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
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="대화로"
          onPress={() => router.back()}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText }}>‹</Text>
        </Pressable>

        {reported ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 14,
              padding: 12,
              backgroundColor: colors.fill,
            }}
          >
            <Text size={14} style={{ flex: 1 }}>
              신고했어요. 목록에서 뺐고, 운영자가 원문을 다시 확인할게요.
            </Text>
            <Button variant="ghost" title="되돌리기" onPress={undo} />
          </View>
        ) : null}

        <View style={{ gap: 16, opacity: reported ? 0.45 : 1 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <StatusTag tone={tagMain.tone}>{tagMain.label}</StatusTag>
            <SourceChip>{item.source === 'LMS' ? 'LMS' : '학과'}</SourceChip>
          </View>
          <Text size={28} style={{ fontWeight: '700' }} accessibilityRole="header">
            {item.title}
          </Text>

          <Card>
            <Field label="언제까지" value={whenLabel(item, now)} />
            <Field label="할 일" value={item.todo} />
            <Field label="왜 나한테 왔나요" value={item.why} />
            {item.target ? <Field label="대상 조건" value={item.target} /> : null}
          </Card>

          {item.quote ? (
            <Card>
              <SectionLabel>원문 문장</SectionLabel>
              <Text>
                {'“'}
                {pre}
                {mark ? (
                  <Text style={{ backgroundColor: colors.chkBg, color: colors.chkFg }}>{mark}</Text>
                ) : null}
                {post}
                {'”'}
              </Text>
              {item.sourceLine ? (
                <Text size={12} style={{ color: colors.fg3, marginTop: 6 }}>
                  {item.sourceLine}
                </Text>
              ) : null}
              <Pressable
                accessibilityRole="link"
                onPress={() => Linking.openURL(item.originalUrl)}
                style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.accentText, fontWeight: '600' }}>
                  {linkLabel(item)}
                </Text>
              </Pressable>
            </Card>
          ) : null}

          <Card>
            <SectionLabel>확신도</SectionLabel>
            <ConfidenceMeter score={item.confidence} />
            <Text size={13} style={{ color: colors.fg2, marginTop: 6 }}>
              {levelWord(item.confidence)} {item.confidence.toFixed(2)}
              {item.confidenceNote ? ` · ${item.confidenceNote}` : ''}
            </Text>
          </Card>
        </View>
      </ScrollView>

      <View style={{ padding: 20, gap: 8, borderTopWidth: 1, borderTopColor: colors.sep }}>
        <Button title={ctaLabel(item)} onPress={() => Linking.openURL(item.originalUrl)} />
        {reported ? null : (
          <Button variant="secondary" title="나한테 해당 안 됨" onPress={() => setSheet(true)} />
        )}
      </View>

      <BottomSheet
        visible={sheet}
        title="어떤 점이 안 맞나요?"
        actionLabel="취소"
        onAction={() => setSheet(false)}
      >
        <Text size={15} style={{ color: colors.fg2, marginBottom: 8 }}>
          알려주시면 비슷한 공지를 다음부터 빼 드릴게요.
        </Text>
        {reasonOptions(check).map((o) => (
          <Pressable
            key={o.reason}
            accessibilityRole="button"
            onPress={() => report(o.reason)}
            style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
          >
            <Text size={16}>{o.label}</Text>
          </Pressable>
        ))}
      </BottomSheet>
    </View>
  );
}
