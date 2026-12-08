import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linking, Pressable, ScrollView, Settings, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Button, Card, SectionLabel, StatusTag, TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { BottomSheet, ConfidenceMeter } from '../../components/input';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useData } from '../../data';
import type { DeadlineItem, ReportReason, WeekReminder } from '../../data';
import { Text, useTheme } from '../../theme';
import { SETTINGS_HREF } from '../nav/routes';
import { KIND_COLORS, KIND_ICON, SCHEDULE_COLORS } from '../week/scheduleTokens';
import {
  DETAIL_TOKENS as T,
  detailView,
  findReminderByRouteId,
  parseReminderId,
  reminderWeekStart,
  type DetailField,
} from './detailFields';
import { isCheck, linkLabel, reasonOptions, splitMark } from './detailModel';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면을 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// QA 빌드 전용: launch arg -qaSheet report 는 신고 시트를 연 상태로 시작한다(시트 캡처용).
const QA_SHEET_OPEN = process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaSheet') === 'report';

function ExternalLinkIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="M15 3h6v6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M10 14 21 3"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function DetailFieldRow({ field, last }: { field: DetailField; last?: boolean }) {
  const { colors, scheme } = useTheme();
  const scheduleColors = SCHEDULE_COLORS[scheme];

  const tagPalette =
    field.tag?.tone === 'overdue'
      ? { bg: scheduleColors.overdue, fg: '#FFFFFF' }
      : field.tag?.tone === 'dd'
        ? { bg: colors.ddBg, fg: colors.ddFg }
        : { bg: colors.fill, fg: colors.fg2 };

  const subColor =
    field.subTone === 'urgent'
      ? scheduleColors.ddFg
      : field.subTone === 'accent'
        ? scheduleColors.accentText
        : colors.fg2;

  const subWeight =
    field.subTone === 'urgent' || field.subTone === 'accent' ? T.fieldSubStrongWeight : '400';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: T.fieldGap,
        paddingVertical: T.fieldPadV,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.sep,
      }}
    >
      <Text
        variant="footnote"
        style={{
          width: T.fieldLabelWidth,
          flexShrink: 0,
          fontSize: T.fieldLabelSize,
          fontWeight: T.fieldLabelWeight,
          lineHeight: T.fieldLabelLeading,
          color: colors.fg2,
        }}
      >
        {field.label}
      </Text>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Text
            variant="statusLine"
            plain
            style={{
              fontSize: T.fieldValueSize,
              lineHeight: T.fieldValueLeading,
              color: colors.fg,
              flexShrink: 1,
            }}
          >
            {field.value}
          </Text>
          {field.tag ? (
            <View
              style={{
                height: T.fieldTagHeight,
                paddingHorizontal: T.fieldTagPadH,
                borderRadius: T.fieldTagRadius,
                backgroundColor: tagPalette.bg,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                variant="tag"
                plain
                style={{
                  fontSize: T.fieldTagFontSize,
                  fontWeight: T.fieldTagFontWeight,
                  color: tagPalette.fg,
                }}
              >
                {field.tag.text}
              </Text>
            </View>
          ) : null}
        </View>
        {field.sub ? (
          field.subTone === 'accent' ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                marginTop: T.fieldSubTop,
              }}
            >
              <Icon name="check" size={14} color={subColor} strokeWidth={2.5} />
              <Text
                variant="meta"
                plain
                style={{
                  fontSize: T.fieldSubSize,
                  lineHeight: T.fieldSubLeading,
                  fontWeight: subWeight,
                  color: subColor,
                  flexShrink: 1,
                }}
              >
                {field.sub}
              </Text>
            </View>
          ) : (
            <Text
              variant="meta"
              plain
              style={{
                marginTop: T.fieldSubTop,
                fontSize: T.fieldSubSize,
                lineHeight: T.fieldSubLeading,
                fontWeight: subWeight,
                color: subColor,
              }}
            >
              {field.sub}
            </Text>
          )
        ) : null}
      </View>
    </View>
  );
}

export function DetailScreen() {
  const { colors, scheme } = useTheme();
  const data = useData();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: rawId } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const reminderKey = parseReminderId(id);
  const reminderYmd = reminderKey?.ymd;
  const reminderRoutineId = reminderKey?.routineId;

  const [deadline, setDeadline] = useState<DeadlineItem | null>(null);
  const [reminder, setReminder] = useState<WeekReminder | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sheet, setSheet] = useState(QA_SHEET_OPEN);
  const now = data.now();

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    setDeadline(null);
    setReminder(null);

    const load = async () => {
      const syncPromise = data.getLastSync().catch(() => null);
      if (reminderYmd && reminderRoutineId) {
        const [list, synced] = await Promise.all([
          data.getWeekReminders(reminderWeekStart(reminderYmd)).catch(() => [] as WeekReminder[]),
          syncPromise,
        ]);
        if (!alive) return;
        setReminder(
          findReminderByRouteId(list, { ymd: reminderYmd, routineId: reminderRoutineId }),
        );
        setLastSync(synced);
        setLoaded(true);
        return;
      }
      if (!id) {
        const synced = await syncPromise;
        if (!alive) return;
        setLastSync(synced);
        setLoaded(true);
        return;
      }
      const [item, synced] = await Promise.all([
        data.getDeadline(id).catch(() => null),
        syncPromise,
      ]);
      if (!alive) return;
      setDeadline(item);
      setLastSync(synced);
      setLoaded(true);
    };

    void load();
    return () => {
      alive = false;
    };
  }, [data, id, reminderYmd, reminderRoutineId]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/week'));

  if (!loaded) {
    return (
      <Screen tone="bg" bottom={false}>
        <ScreenHeader />
      </Screen>
    );
  }

  if (reminderYmd && reminderRoutineId && !reminder) {
    return (
      <Screen tone="bg">
        <ScreenHeader />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: T.padH,
            gap: 16,
          }}
        >
          <Text variant="title2" style={{ textAlign: 'center', color: colors.fg }}>
            알림을 찾지 못했어요
          </Text>
          <Button variant="secondary" layout="inline" title="뒤로 가기" onPress={goBack} />
        </View>
      </Screen>
    );
  }

  const entry = reminder ?? deadline;
  if (!entry) {
    return (
      <Screen tone="bg" bottom={false}>
        <ScreenHeader />
      </Screen>
    );
  }

  const view = detailView(entry, now, lastSync);
  const kindTone = KIND_COLORS[scheme][view.kindTag.kind];
  const reported = !!deadline?.reported;
  const check = deadline ? isCheck(deadline) : false;
  const [pre, mark, post] = deadline?.quote
    ? splitMark(deadline.quote, deadline.quoteMark)
    : ['', '', ''];
  const hasBottomBar = Boolean(view.cta || view.canReport);

  const report = async (reason: ReportReason) => {
    if (!deadline) return;
    await data.reportNotApplicable(deadline.id, reason);
    setDeadline(await data.getDeadline(deadline.id));
    setSheet(false);
  };

  const undo = async () => {
    if (!deadline) return;
    await data.undoReport(deadline.id);
    setDeadline(await data.getDeadline(deadline.id));
  };

  const onPressCta = () => {
    if (!view.cta) return;
    if (view.cta.tone === 'secondary') {
      router.push((view.cta.href ?? SETTINGS_HREF.routines) as never);
      return;
    }
    if (deadline?.originalUrl?.trim()) {
      void Linking.openURL(deadline.originalUrl);
    }
  };

  return (
    <Screen tone="bg" bottom={false}>
      <ScreenHeader />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: T.padH,
          paddingTop: T.topPad,
          paddingBottom: hasBottomBar
            ? T.scrollPadBottom + T.bottomGradientHeight
            : T.scrollPadBottom + insets.bottom,
        }}
      >
        {reported ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 18,
              padding: 12,
              marginBottom: 16,
              backgroundColor: colors.accentSoft,
            }}
          >
            <Text variant="subhead" style={{ flex: 1 }}>
              신고했어요. 목록에서 뺐고, 운영자가 원문을 다시 확인할게요.
            </Text>
            <Button variant="ghost" title="되돌리기" onPress={undo} />
          </View>
        ) : null}

        <View style={{ opacity: reported ? 0.45 : 1 }}>
          <Text
            variant="title1"
            accessibilityRole="header"
            style={{
              fontSize: T.titleSize,
              fontWeight: T.titleWeight,
              lineHeight: T.titleLeading,
              letterSpacing: T.titleSize * T.titleTrackingEm,
              color: colors.fg,
            }}
          >
            {view.title}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: T.metaGap,
              marginTop: T.metaTop,
            }}
          >
            <View
              style={{
                height: T.kindTagHeight,
                paddingLeft: T.kindTagPadLeft,
                paddingRight: T.kindTagPadRight,
                borderRadius: T.kindTagRadius,
                backgroundColor: kindTone.bg,
                flexDirection: 'row',
                alignItems: 'center',
                gap: T.kindTagGap,
                flexShrink: 0,
              }}
            >
              <Icon
                name={KIND_ICON[view.kindTag.kind]}
                size={T.kindTagIconSize}
                color={kindTone.fg}
                strokeWidth={T.kindTagIconStroke}
              />
              <Text
                variant="tag"
                style={{
                  fontSize: T.kindTagFontSize,
                  fontWeight: T.kindTagFontWeight,
                  color: kindTone.fg,
                }}
              >
                {view.kindTag.word}
              </Text>
            </View>
            {view.course ? (
              <Text
                variant="meta"
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  flex: 1,
                  fontSize: T.courseSize,
                  lineHeight: T.courseLeading,
                  color: colors.fg2,
                }}
              >
                {view.course}
              </Text>
            ) : null}
          </View>

          {view.origTitle ? (
            <View
              style={{
                marginTop: T.origTop,
                backgroundColor: colors.fill,
                borderRadius: T.origRadius,
                paddingVertical: T.origPadV,
                paddingHorizontal: T.origPadH,
              }}
            >
              <Text
                variant="footnote"
                style={{
                  fontSize: T.origLabelSize,
                  fontWeight: T.origLabelWeight,
                  lineHeight: T.origLabelLeading,
                  color: colors.fg2,
                }}
              >
                LMS 원래 제목
              </Text>
              <Text
                variant="meta"
                style={{
                  marginTop: T.origValueTop,
                  fontSize: T.origValueSize,
                  lineHeight: T.origValueLeading,
                  color: colors.fg,
                }}
              >
                {view.origTitle}
              </Text>
            </View>
          ) : null}

          <View
            style={{
              marginTop: T.fieldsTop,
              backgroundColor: colors.surface,
              borderWidth: T.fieldsBorder,
              borderColor: colors.sep,
              borderRadius: T.fieldsRadius,
              paddingHorizontal: T.fieldsPadH,
            }}
          >
            {view.fields.map((field, index) => (
              <DetailFieldRow
                key={field.label}
                field={field}
                last={index === view.fields.length - 1}
              />
            ))}
          </View>

          {deadline?.quote ? (
            <View style={{ marginTop: T.quoteTop }}>
              <SectionLabel>원문 문장</SectionLabel>
              <Card
                style={{
                  gap: 6,
                  borderRadius: 26,
                  borderWidth: 1,
                  borderColor: colors.sep,
                }}
              >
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
                {deadline.sourceLine ? (
                  <Text variant="footnote" style={{ color: colors.fg2 }}>
                    {deadline.sourceLine}
                  </Text>
                ) : null}
                {deadline.originalUrl?.trim() ? (
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => Linking.openURL(deadline.originalUrl)}
                    style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
                  >
                    <Text variant="body" style={{ color: colors.accentText, fontWeight: '600' }}>
                      {linkLabel(deadline)}
                    </Text>
                  </Pressable>
                ) : null}
              </Card>
            </View>
          ) : null}

          <View
            style={{
              marginTop: T.provenanceTop,
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: T.provenanceGap,
            }}
          >
            <View style={{ marginTop: 2.5 }}>
              <Icon
                name={view.provenance.icon}
                size={T.provenanceIconSize}
                color={colors.fg3}
                strokeWidth={2}
              />
            </View>
            <Text
              variant="footnote"
              plain
              style={{
                flex: 1,
                fontSize: T.provenanceSize,
                lineHeight: T.provenanceLeading,
                color: colors.fg3,
              }}
            >
              {view.provenance.text}
            </Text>
          </View>

          {deadline && (deadline.tag === '변경' || check) ? (
            <View
              style={{
                marginTop: T.fieldsTop,
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              {deadline.tag === '변경' ? <StatusTag tone="changed">변경</StatusTag> : null}
              {deadline.tag === '변경' && deadline.previous ? (
                <Text variant="footnote" plain style={{ color: colors.fg2 }}>
                  이전 기한 {deadline.previous}
                </Text>
              ) : null}
              {check ? <StatusTag tone="check">확인 필요</StatusTag> : null}
            </View>
          ) : null}

          {deadline ? (
            <View style={{ marginTop: T.fieldsTop }}>
              <SectionLabel>확신도</SectionLabel>
              <Card
                style={{
                  gap: 6,
                  paddingVertical: 14,
                  borderRadius: 26,
                  borderWidth: 1,
                  borderColor: colors.sep,
                }}
              >
                <ConfidenceMeter score={deadline.confidence} precise />
                {deadline.confidenceNote ? (
                  <Text variant="footnote" style={{ color: colors.fg2 }}>
                    {deadline.confidenceNote}
                  </Text>
                ) : null}
              </Card>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {hasBottomBar ? (
        <View
          style={{
            paddingHorizontal: T.bottomPadH,
            paddingTop: 4,
            paddingBottom: T.bottomPadBottom + insets.bottom,
            gap: 4,
            backgroundColor: colors.bg,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: -T.bottomGradientHeight,
              height: T.bottomGradientHeight,
            }}
          >
            <Svg width="100%" height={T.bottomGradientHeight}>
              <Defs>
                <LinearGradient id="detailBottomFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.bg} stopOpacity="0" />
                  <Stop offset="1" stopColor={colors.bg} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height={T.bottomGradientHeight}
                fill="url(#detailBottomFade)"
              />
            </Svg>
          </View>

          {view.cta ? (
            <Pressable
              accessibilityRole="button"
              onPress={onPressCta}
              style={({ pressed }) => ({
                height: T.ctaHeight,
                borderRadius: T.ctaRadius,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: T.ctaIconGap,
                backgroundColor: view.cta?.tone === 'secondary' ? colors.fill : colors.accent,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Text
                variant="statusLine"
                style={{
                  fontSize: T.ctaFontSize,
                  fontWeight: T.ctaFontWeight,
                  color: view.cta.tone === 'secondary' ? colors.fg : colors.accentFg,
                }}
              >
                {view.cta.label}
              </Text>
              {view.cta.external ? (
                <ExternalLinkIcon size={T.ctaIconSize} color={colors.accentFg} />
              ) : null}
            </Pressable>
          ) : null}

          {view.canReport ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setSheet(true)}
              style={({ pressed }) => ({
                minHeight: T.reportHeight,
                height: T.reportHeight,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text
                variant="meta"
                style={{
                  fontSize: T.reportFontSize,
                  fontWeight: T.reportFontWeight,
                  color: colors.fg2,
                }}
              >
                나한테 해당 안 됨
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <BottomSheet
        visible={sheet && !!deadline}
        title="어떤 점이 안 맞나요?"
        cancelLabel="취소"
        onCancel={() => setSheet(false)}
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
