import { Linking, ScrollView, View } from 'react-native';
import { Button, Card } from '../../components/display';
import { Screen } from '../../components/Screen';
import { Text, useTheme } from '../../theme';
import { noticeLinks, TESTER_NOTICE } from './testerNotice';

// 테스터 빌드 첫 로그인 뒤 한 장. 설정에서 다시 열 수도 있다. 주소가 빈 줄은 그리지 않는다.
export function TesterNotice({ onClose }: { onClose: () => void }) {
  const { colors } = useTheme();
  const links = noticeLinks();
  return (
    <Screen tone="grouped">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 24, gap: 20 }}
      >
        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {TESTER_NOTICE.title}
        </Text>
        <Card style={{ gap: 14 }}>
          {TESTER_NOTICE.lines.map((line, i) => (
            <Text key={line} variant="body">{`${i + 1}. ${line}`}</Text>
          ))}
        </Card>
        {links.notice ? (
          <Button
            variant="ghost"
            title={TESTER_NOTICE.noticeLink}
            onPress={() => void Linking.openURL(links.notice as string)}
          />
        ) : null}
        {links.feedback ? (
          <View style={{ gap: 4 }}>
            <Button
              variant="ghost"
              title={TESTER_NOTICE.feedbackLink}
              onPress={() => void Linking.openURL(links.feedback as string)}
            />
            <Text variant="footnote" style={{ color: colors.fg3, textAlign: 'center' }}>
              {TESTER_NOTICE.feedbackHint}
            </Text>
          </View>
        ) : null}
        <Button large title={TESTER_NOTICE.close} onPress={onClose} />
      </ScrollView>
    </Screen>
  );
}
