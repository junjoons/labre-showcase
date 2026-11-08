import { View } from 'react-native';
import { Button } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { Icon } from '../../components/icons';

/** 이번 주 마감이 없을 때의 빈 상태. 다음 주 미리 보기로 전환한다. */
export function WeekEmpty({ onPreviewNext }: { onPreviewNext: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 40 }}>
      <Icon name="check" size={40} color={colors.fg3} />
      <Text variant="title2" style={{ fontWeight: '700' }}>
        이번 주는 마감이 없어요
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, textAlign: 'center' }}>
        새 공지가 올라오면 해당되는지 확인하고 알려드릴게요.
      </Text>
      <Button variant="secondary" title="다음 주 미리 보기" onPress={onPreviewNext} />
    </View>
  );
}
