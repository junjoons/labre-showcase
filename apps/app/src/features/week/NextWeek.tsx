import { Text, useTheme } from '../../theme';

/** 다음 주 탭 하단 안내 문구. */
export function NextWeekFooter() {
  const { colors } = useTheme();
  return (
    <Text variant="footnote" style={{ color: colors.fg3, paddingHorizontal: 16 }}>
      다음 주 일정은 공지가 바뀌면 달라질 수 있어요.
    </Text>
  );
}
