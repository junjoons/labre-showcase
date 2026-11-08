import { View } from 'react-native';
import { Text, useTheme } from '../../theme';

/** 데이터 연결 정보가 없는 빌드. 목 데이터를 보이지 않고 이 화면만 보인다. */
export function ConfigErrorScreen() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 32,
        backgroundColor: colors.bg,
      }}
    >
      <Text variant="title2" style={{ fontWeight: '700' }} accessibilityRole="header">
        설정 오류
      </Text>
      <Text variant="body" style={{ color: colors.fg2, textAlign: 'center' }}>
        데이터 연결 정보가 없는 빌드예요. 앱을 다시 설치하거나 문의해 주세요.
      </Text>
    </View>
  );
}
