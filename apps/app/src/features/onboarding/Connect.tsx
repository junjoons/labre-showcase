import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ProgressBar } from '../../components/input';
import { TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { SecureLoginCard, type LoginValues } from '../vault/SecureLoginCard';

// S-02 LMS 연결 (Onboarding-2). ICS 주소 대신 보안 로그인 카드(DECISIONS 스펙 충돌 해석).
// onSubmit은 값을 꺼내 제공자에 넘기기만 한다. 여기서는 저장·출력하지 않는다.
export function Connect({
  onSubmit,
  onSkip,
  onBack,
}: {
  onSubmit: (values: LoginValues) => void;
  onSkip: () => void;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  const [valid, setValid] = useState(false);
  const take = useRef<(() => LoginValues) | null>(null);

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
        <View style={{ flex: 1 }}>
          <ProgressBar step={2} total={3} />
        </View>
      </View>

      <Text size={26} style={{ fontWeight: '700', lineHeight: 34 }} accessibilityRole="header">
        {'HY-ON 계정을\n연결해 주세요'}
      </Text>
      <Text size={15} style={{ color: colors.fg2 }}>
        마감을 읽기만 해요. 과제 제출이나 글쓰기는 못 해요.
      </Text>

      <SecureLoginCard onValidChange={setValid} takeRef={take} />

      <View style={{ gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="다음"
          accessibilityState={{ disabled: !valid }}
          disabled={!valid}
          onPress={() => take.current && onSubmit(take.current())}
          style={{
            minHeight: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: valid ? colors.accent : colors.fill,
          }}
        >
          <Text
            size={17}
            style={{ color: valid ? colors.accentFg : colors.fg3, fontWeight: '600' }}
          >
            다음
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="나중에 연결할게요"
          onPress={onSkip}
          style={{
            minHeight: Math.max(44, TOUCH_MIN),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text size={15} style={{ color: colors.accentText, fontWeight: '600' }}>
            나중에 연결할게요
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
