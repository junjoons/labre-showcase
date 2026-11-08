import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text, useTheme } from '../../theme';
import { registerDevicePush } from '../push/pushRuntime';
import { Button } from '../../components/display';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';

// S-04 알림 허용 (Onboarding-4). 홈 화면 추가 안내는 네이티브 앱이라 넣지 않는다.
type Phase = 'ask' | 'allowed' | 'denied';

const CHECKS = [
  '마감 하루 전 18시에 한 번',
  '일정이 바뀌면 바로 (밤 9시~아침 8시 제외)',
  '주 5건을 넘기지 않아요',
];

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
      <ScreenHeader onPress={onBack} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, gap: 20 }}>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          마지막 단계
        </Text>

        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {'마감을 놓치지 않게\n알림을 켜 주세요'}
        </Text>

        <View style={{ gap: 10 }}>
          {CHECKS.map((c) => (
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
            <Text variant="body">
              {phase === 'allowed'
                ? '알림을 켰어요. 첫 브리핑은 월요일 오전 8시 30분에 보내요.'
                : '나중에 설정 › 알림에서 켤 수 있어요. 그동안은 앱을 열면 이번 주 마감을 볼 수 있어요.'}
            </Text>
          </View>
        )}

        {phase === 'ask' ? (
          <View style={{ gap: 8 }}>
            <Button large title="알림 허용하기" onPress={ask} />
            <Button variant="ghost" title="나중에 할게요" onPress={onDone} />
          </View>
        ) : (
          <Button large title="Labre 시작하기" onPress={onDone} />
        )}
      </ScrollView>
    </Screen>
  );
}
