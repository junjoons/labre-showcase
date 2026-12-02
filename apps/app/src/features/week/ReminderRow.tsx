import { Pressable, useWindowDimensions, View } from 'react-native';
import { StatusTag, TOUCH_MIN } from '../../components/display';
import type { WeekReminder } from '../../data';
import { Text, useTheme } from '../../theme';
import { deadlineColumnWidth } from '../chat/cards/deadlineColumn';
import { reminderSubLine } from './weekModel';

/** 일정 탭의 리마인더 한 줄. DeadlineRow와 같은 줄 높이·글자 크기·간격 토큰을 따르며 탭하면 알림 루틴 화면으로 이동한다. */
export function ReminderRow({
  reminder,
  onPress,
}: {
  reminder: WeekReminder;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH_MIN, gap: 8 }}
    >
      <View style={{ flex: 1, paddingVertical: 12, gap: 2 }}>
        <Text variant="headline">{reminder.title}</Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {reminderSubLine(reminder.trigger)}
        </Text>
      </View>
      <View
        style={{
          width: deadlineColumnWidth(fontScale),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 8,
        }}
      >
        {reminder.time ? (
          <Text variant="meta" tabular numberOfLines={1} style={{ color: colors.fg2 }}>
            {reminder.time}
          </Text>
        ) : null}
        <StatusTag tone="na">알림</StatusTag>
      </View>
    </Pressable>
  );
}
