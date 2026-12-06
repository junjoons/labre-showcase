import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import {
  DEADLINE_SAVED_ACTION,
  DEADLINE_SAVED_HEADER,
  DEADLINE_SAVED_NOTE,
  DEADLINE_SAVED_WEEK_HREF,
  deadlineSavedView,
  type DeadlineSavedItem,
} from './deadlineSavedModel';

/**
 * 대화 안 일정 등록 확인 카드(D-496):
 * 왼쪽 36 체크 칩 + '일정에 넣었어요'·제목·과목 + 오른쪽 D-day 칩,
 * 아래 달력 아이콘·날짜·시각, 맨 아래 선 위 안내 + [일정 보기](이번 주 탭 이동).
 */
export function DeadlineSavedCard({ title, course, dueAt, timeUnknown }: DeadlineSavedItem) {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const view = deadlineSavedView({ title, course, dueAt, timeUnknown }, data.now());

  return (
    <Card kind="chat">
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            backgroundColor: colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon name="check" size={18} color={colors.accentText} strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            variant="caption"
            style={{ fontSize: 13, fontWeight: '500', lineHeight: 18, color: colors.fg2 }}
          >
            {DEADLINE_SAVED_HEADER}
          </Text>
          <Text
            variant="chatBodyStrong"
            style={{ fontWeight: '700', color: colors.fg, marginTop: 2 }}
          >
            {view.title}
          </Text>
          {view.course ? (
            <Text variant="meta" style={{ color: colors.fg2, marginTop: 2 }}>
              {view.course}
            </Text>
          ) : null}
        </View>
        <View style={{ flexShrink: 0 }}>
          <StatusTag tone={view.chip.tone}>{view.chip.label}</StatusTag>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <Icon name="calendar" size={16} color={colors.fg2} strokeWidth={2} />
        <Text variant="sectionLabel" plain style={{ color: colors.fg, flexShrink: 1 }}>
          {view.whenText}
        </Text>
      </View>

      <View
        style={{
          marginTop: 12,
          paddingTop: 4,
          borderTopWidth: 1,
          borderTopColor: colors.sep,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Text variant="footnote" style={{ color: colors.fg2, flex: 1 }}>
          {DEADLINE_SAVED_NOTE}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={DEADLINE_SAVED_ACTION}
          onPress={() => router.navigate(DEADLINE_SAVED_WEEK_HREF)}
          style={({ pressed }) => ({
            minHeight: TOUCH_MIN,
            justifyContent: 'center',
            paddingHorizontal: 4,
            flexShrink: 0,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text variant="sectionLabel" style={{ color: colors.accentText }}>
            {DEADLINE_SAVED_ACTION}
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}
