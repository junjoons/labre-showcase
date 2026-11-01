import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, useTheme } from '../../theme';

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
    } catch {
      setPhase('denied');
    }
  };

  const button = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: 52,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.fg,
      }}
    >
      <Text size={17} style={{ color: colors.bg, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 20 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          onPress={onBack}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text size={22}>‹</Text>
        </Pressable>
        <Text size={15} style={{ color: colors.fg2 }}>
          마지막 단계
        </Text>
      </View>

      <Text size={26} style={{ fontWeight: '700', lineHeight: 34 }} accessibilityRole="header">
        {'마감을 놓치지 않게\n알림을 켜 주세요'}
      </Text>

      <View style={{ gap: 10 }}>
        {CHECKS.map((c) => (
          <Text key={c} size={16}>
            {`✓ ${c}`}
          </Text>
        ))}
      </View>

      {phase !== 'ask' && (
        <View
          accessibilityRole="alert"
          style={{ borderRadius: 14, padding: 16, backgroundColor: colors.fill }}
        >
          <Text size={15}>
            {phase === 'allowed'
              ? '알림을 켰어요. 첫 브리핑은 월요일 오전 8시 30분에 보내요.'
              : '나중에 설정 › 알림에서 켤 수 있어요. 그동안은 앱을 열면 이번 주 마감을 볼 수 있어요.'}
          </Text>
        </View>
      )}

      {phase === 'ask' ? (
        <View style={{ gap: 8 }}>
          {button('알림 허용하기', ask)}
          <Pressable
            accessibilityRole="link"
            onPress={onDone}
            style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text size={15} style={{ color: colors.fg2 }}>
              나중에 할게요
            </Text>
          </Pressable>
        </View>
      ) : (
        button('Labre 시작하기', onDone)
      )}
    </ScrollView>
  );
}
