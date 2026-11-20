import { Image, Linking, Pressable, View } from 'react-native';
import { Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import { parseMarkdown } from '../markdown';
import { MarkdownText } from '../MarkdownText';
import type { OrderDoneLine } from '../approvalView';

export function ResultCard({
  title,
  plain,
  receiptNo,
  screenshotUri,
  sourceUrl,
  done,
}: {
  title: string;
  /** 템플릿 문구면 true. 아니면 어시스턴트가 쓴 보고라 Markdown으로 그린다 */
  plain?: boolean;
  receiptNo?: string;
  screenshotUri?: string;
  sourceUrl?: string;
  /** 지시 허가로 카드 없이 한 일(결정 10, D-243). 워커가 코드로 만든 줄이라 보고문 아래 따로, 글자 그대로 그린다 */
  done?: OrderDoneLine[];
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
      {done && done.length > 0 ? (
        <View
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: colors.sep,
            gap: 6,
          }}
        >
          <Text variant="footnote" style={{ color: colors.fg2 }} accessibilityRole="header">
            시키신 대로 승인 카드 없이 한 일
          </Text>
          {done.map((line, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Text variant="subhead" style={{ color: line.ok ? colors.fg3 : colors.ddFg }}>
                {line.ok ? '•' : '!'}
              </Text>
              <Text variant="subhead" style={{ flex: 1 }}>
                {line.text}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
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
