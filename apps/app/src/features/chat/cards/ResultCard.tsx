import { Image, Linking, Pressable, View } from 'react-native';
import { Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import { parseMarkdown } from '../markdown';
import { MarkdownText } from '../MarkdownText';

export function ResultCard({
  title,
  plain,
  receiptNo,
  screenshotUri,
  sourceUrl,
}: {
  title: string;
  /** 템플릿 문구면 true. 아니면 어시스턴트가 쓴 보고라 Markdown으로 그린다 */
  plain?: boolean;
  receiptNo?: string;
  screenshotUri?: string;
  sourceUrl?: string;
}) {
  const { colors } = useTheme();
  return (
    <Card kind="chat">
      <StatusTag tone="fill">완료</StatusTag>
      {plain ? (
        <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
          {title}
        </Text>
      ) : (
        <View style={{ marginTop: 10 }}>
          <MarkdownText blocks={parseMarkdown(title)} color={colors.fg} />
        </View>
      )}
      {receiptNo ? (
        <Text variant="subhead" style={{ marginTop: 4 }}>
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
