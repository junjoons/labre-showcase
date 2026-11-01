import { Image, Linking, Pressable } from 'react-native';
import { Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';

export function ResultCard({
  title,
  receiptNo,
  screenshotUri,
  sourceUrl,
}: {
  title: string;
  receiptNo?: string;
  screenshotUri?: string;
  sourceUrl?: string;
}) {
  const { colors } = useTheme();
  return (
    <Card>
      <StatusTag tone="fill">완료</StatusTag>
      <Text size={16} style={{ fontWeight: '700', marginTop: 10 }}>
        {title}
      </Text>
      {receiptNo ? (
        <Text size={13} style={{ marginTop: 4 }}>
          {`접수 번호 ${receiptNo}`}
        </Text>
      ) : null}
      {screenshotUri ? (
        <Image
          accessibilityLabel="완료 화면"
          source={{ uri: screenshotUri }}
          style={{ height: 160, borderRadius: 10, marginTop: 10 }}
          resizeMode="cover"
        />
      ) : null}
      {sourceUrl ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(sourceUrl)}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>원문 보기 ›</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}
