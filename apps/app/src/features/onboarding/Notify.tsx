import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text, useTheme } from '../../theme';
import { registerDevicePush } from '../push/pushRuntime';
import { Button } from '../../components/display';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';
import { HeaderProgress } from './HeaderProgress';
import { NOTIFY_ALLOWED, NOTIFY_CHECKS, NOTIFY_DENIED, stepNumber } from './onboardingModel';

// S-04 알림 허용 (Onboarding-4). 홈 화면 추가 안내는 네이티브 앱이라 넣지 않는다.
type Phase = 'ask' | 'allowed' | 'denied';

export function Notify({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { colors } = useTheme();
  const [phase, setPhase] = useState<Phase>('ask');

  const ask = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      setPhase(status === 'granted' ? 'allowed' : 'denied');
      if (status === 'granted') void registerDevicePush();
    } catch {
      setPhase('denied');
    }
  };

  return (
    <Screen>
      <ScreenHeader
        onPress={onBack}
        trailing={<HeaderProgress step={stepNumber('/onboarding/notify')} />}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, gap: 20 }}>
        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {'마감을 놓치지 않게\n알림을 켜 주세요'}
        </Text>

        <View style={{ gap: 10 }}>
          {NOTIFY_CHECKS.map((c) => (
            <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="check" size={18} color={colors.accentText} />
              <Text variant="body" style={{ flex: 1 }}>
                {c}
              </Text>
            </View>
          ))}
        </View>

        {phase !== 'ask' && (
          <View
            accessibilityRole="alert"
            style={{ borderRadius: 14, padding: 16, backgroundColor: colors.fill }}
          >
            <Text variant="body">{phase === 'allowed' ? NOTIFY_ALLOWED : NOTIFY_DENIED}</Text>
          </View>
        )}

        {phase === 'ask' ? (
          <View style={{ gap: 8 }}>
            <Button title="알림 허용하기" onPress={ask} />
            <Button variant="ghost" title="나중에 할게요" onPress={onDone} />
          </View>
        ) : (
          <Button title="Labre 시작하기" onPress={onDone} />
        )}
      </ScrollView>
    </Screen>
  );
}
