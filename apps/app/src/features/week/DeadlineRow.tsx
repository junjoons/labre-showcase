import { Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { TOUCH_MIN } from '../../components/display';
import type { DeadlineItem } from '../../data';
import { Text, useTheme } from '../../theme';
import { DeadlineColumn } from '../chat/cards/DeadlineCard';
import { rowColumn, rowSubLine } from './rowColumn';

export function DeadlineRow({
  item,
  now,
  onPress,
}: {
  item: DeadlineItem;
  now: Date;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const optional = item.tag === '선택';
  // 가장 큰 글자에서는 오른쪽 열이 넓어져 제목이 좁아지니 원문 버튼은 상세에 맡긴다.
  const { fontScale } = useWindowDimensions();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH_MIN, gap: 8 }}>
      <Pressable
        accessibilityRole={optional ? undefined : 'button'}
        disabled={optional}
        onPress={onPress}
        style={{ flex: 1, paddingVertical: 12, gap: 2 }}
      >
        <Text variant="headline">{item.title}</Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {rowSubLine(item, now)}
        </Text>
      </Pressable>
      <DeadlineColumn ymd={item.ymd} time={item.time} now={now} col={rowColumn(item, now)} />
      {/* 주소가 없으면(LMS 주소 없는 행, 이전 서버) 열 수 없으니 숨긴다 */}
      {item.originalUrl && fontScale <= 1.3 ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(item.originalUrl)}
          style={{ minHeight: TOUCH_MIN, minWidth: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>원문</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
