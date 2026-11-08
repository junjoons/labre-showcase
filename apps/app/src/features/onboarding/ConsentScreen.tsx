import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Card } from '../../components/display';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Text, useTheme } from '../../theme';
import { AI_CONSENT } from './consent';

// D-11 AI 데이터 공유 동의(App Store 5.1.2(i)). 문구는 consent.ts 템플릿 하나에서 온다.
export function Consent({
  onAgree,
  onLater,
}: {
  onAgree: () => Promise<void>;
  onLater: () => void;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const agree = async () => {
    setBusy(true);
    setError(false);
    try {
      await onAgree();
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <Screen tone="grouped">
      <ScreenHeader onPress={onLater} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 8, gap: 20 }}
      >
        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {AI_CONSENT.title}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {AI_CONSENT.intro}
        </Text>

        <Card style={{ paddingVertical: 4 }}>
          {AI_CONSENT.items.map((item, i) => (
            <View
              key={item.title}
              accessible
              style={{
                flexDirection: 'row',
                gap: 12,
                paddingVertical: 12,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.sep,
              }}
            >
              <View style={{ paddingTop: 2 }}>
                <Icon name="check" size={18} color={colors.accentText} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="body" style={{ fontWeight: '600' }}>
                  {item.title}
                </Text>
                <Text variant="subhead" style={{ color: colors.fg2 }}>
                  {item.body}
                </Text>
              </View>
            </View>
          ))}
        </Card>

        {error ? (
          <View
            accessibilityRole="alert"
            style={{ borderRadius: 14, padding: 16, backgroundColor: colors.destructiveSoft }}
          >
            <Text variant="body" style={{ color: colors.destructive }}>
              동의를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.
            </Text>
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <Button large title={AI_CONSENT.agree} disabled={busy} onPress={() => void agree()} />
          <Button variant="ghost" title={AI_CONSENT.later} onPress={onLater} />
        </View>
        <Text variant="footnote" style={{ color: colors.fg3, textAlign: 'center' }}>
          {`문구 버전 ${AI_CONSENT.version}`}
        </Text>
      </ScrollView>
    </Screen>
  );
}
