import { View } from 'react-native';
import type { ChipKey } from '../../../../../packages/shared/src/templates/chips';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import { sectionChipColors, sectionChipIcon, sectionChipLabel } from './sectionChipModel';

/**
 * 말풍선 안 구분 칩(D-194): 둥근 알약 + 선 아이콘 + 이름 + 개수. 칩 안에는 이모지를 그리지 않는다.
 * 첫 판은 누를 수 없다. VoiceOver에서는 제목이라 로터로 구분 사이를 건넌다.
 */
export function SectionChip({
  chipKey,
  label,
  count,
}: {
  chipKey: ChipKey;
  label: string;
  count: number | null;
}) {
  const { colors } = useTheme();
  const c = sectionChipColors(chipKey, colors);
  const text = sectionChipLabel(label, count);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={text.a11y}
      style={{
        alignSelf: 'flex-start',
        maxWidth: '100%',
        minHeight: 28,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 14,
        paddingHorizontal: 10,
        paddingVertical: 4,
        backgroundColor: c.bg,
      }}
    >
      <Icon name={sectionChipIcon(chipKey)} size={15} color={c.icon} strokeWidth={2} />
      {/* 큰 글자에서 이름이 길면 칩 안에서 줄을 바꾼다(잘림 없음) */}
      <Text variant="sectionLabel" style={{ color: c.fg, flexShrink: 1 }}>
        {label}
        {text.count ? (
          <Text variant="sectionLabel" style={{ color: c.fg, fontWeight: '400' }}>
            {text.count}
          </Text>
        ) : null}
      </Text>
    </View>
  );
}
