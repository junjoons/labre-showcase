import { Pressable, ScrollView } from 'react-native';
import { Text, useTheme } from '../../theme';

export const QUICK_CHIPS = ['이번 주 남은 마감', '출결 알려줘', '다음 주 미리 보기'] as const;

export function QuickChips({ onPick }: { onPick: (text: string) => void }) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
    >
      {QUICK_CHIPS.map((c) => (
        <Pressable
          key={c}
          accessibilityRole="button"
          accessibilityLabel={c}
          onPress={() => onPick(c)}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            borderRadius: 22,
            paddingHorizontal: 14,
            backgroundColor: colors.accentSoft,
          }}
        >
          <Text variant="subhead" style={{ color: colors.accentText, fontWeight: '600' }}>
            {c}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
