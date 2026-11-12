import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { HeaderProgress } from './HeaderProgress';
import { Button } from '../../components/display';
import { BottomSheet } from '../../components/input';
import { DEMO } from './demo';
import { Text, useTheme } from '../../theme';
import { SecureLoginCard, type LoginValues } from '../vault/SecureLoginCard';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';

// S-02 LMS 연결 (Onboarding-2). ICS 주소 대신 보안 로그인 카드(DECISIONS 스펙 충돌 해석).
// onSubmit은 값을 꺼내 제공자에 넘기기만 한다. 여기서는 저장·출력하지 않는다.
export function Connect({
  onSubmit,
  onSkip,
  onDemo,
  onBack,
}: {
  onSubmit: (values: LoginValues) => void;
  onSkip: () => void;
  /** 확인 시트에서 체험을 고르면 부른다. RPC와 다음 단계는 호출한 쪽 몫. */
  onDemo: () => Promise<boolean>;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  const [valid, setValid] = useState(false);
  const take = useRef<(() => LoginValues) | null>(null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoError, setDemoError] = useState(false);
  const confirmDemo = async () => {
    setBusy(true);
    const ok = await onDemo();
    setBusy(false);
    setDemoError(!ok);
    if (ok) setSheet(false);
  };

  return (
    <Screen>
      <ScreenHeader onPress={onBack} trailing={<HeaderProgress step={2} />} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, gap: 20 }}>
        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {'HY-ON 계정을\n연결해 주세요'}
        </Text>

        <SecureLoginCard onValidChange={setValid} takeRef={take} />

        <View style={{ gap: 8 }}>
          <Button
            large
            title="다음"
            disabled={!valid}
            onPress={() => take.current && onSubmit(take.current())}
          />
          <Button variant="ghost" title="나중에 연결할게요" onPress={onSkip} />
          <Button variant="ghost" title={DEMO.link} onPress={() => setSheet(true)} />
        </View>
      </ScrollView>
      <BottomSheet
        visible={sheet}
        title={DEMO.sheetTitle}
        actionLabel={DEMO.cancel}
        onAction={() => {
          setSheet(false);
          setDemoError(false);
        }}
      >
        <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
          {demoError ? DEMO.failed : DEMO.sheetBody}
        </Text>
        <Button title={DEMO.confirm} disabled={busy} onPress={() => void confirmDemo()} />
      </BottomSheet>
    </Screen>
  );
}
