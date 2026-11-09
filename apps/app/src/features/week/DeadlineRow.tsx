import { Linking, Pressable, View } from 'react-native';
import { SourceChip, StatusTag, TOUCH_MIN, type TagTone } from '../../components/display';
import type { DeadlineItem } from '../../data';
import { Text, useTheme } from '../../theme';
import { ddayLabel } from './ddayLabel';
import { itemBadge, rowSub } from './deadlineSub';

/** D-1·D-2만 강조색, 그 외 중립색. */
export function ddayTone(days: number): TagTone {
  return days === 1 || days === 2 ? 'dday' : 'fill';
}

export function DeadlineRow({
  item,
  days,
  now,
  onPress,
}: {
  item: DeadlineItem;
  /** 오늘 기준 남은 일수 */
  days: number;
  now: Date;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const optional = item.tag === '선택';
  const chip: { tone: TagTone; label: string } =
    item.tag === '변경'
      ? { tone: 'changed', label: '변경' }
      : item.tag === '확인 필요'
        ? { tone: 'check', label: '확인 필요' }
        : optional
          ? { tone: 'na', label: '선택' }
          : { tone: ddayTone(days), label: ddayLabel(days) };
  const sub = optional ? '알림 없음 · 브리핑에만' : rowSub(item, now);
  const badge = itemBadge(item);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH_MIN }}>
      <Pressable
        accessibilityRole={optional ? undefined : 'button'}
        disabled={optional}
        onPress={onPress}
        style={{ flex: 1, paddingVertical: 10, gap: 4 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <StatusTag tone={chip.tone}>{chip.label}</StatusTag>
          <SourceChip>{item.source}</SourceChip>
          {badge ? <SourceChip>{badge}</SourceChip> : null}
        </View>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {item.title}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {sub}
        </Text>
      </Pressable>
      {/* 주소가 없으면(LMS 주소 없는 행, 이전 서버) 열 수 없으니 숨긴다 */}
      {item.originalUrl ? (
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
