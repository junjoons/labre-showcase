import { useState } from 'react';
import { ScrollView, Settings, View } from 'react-native';
import { BottomSheet, ProgressBar } from '../../components/input';
import { Button, Card } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { Logo } from '../../components/Logo';
import { Screen } from '../../components/Screen';
import { DeletionNotice } from '../auth/DeletionNotice';
import { DEMO } from './demo';
import { ONBOARDING_TOTAL, stepNumber } from './onboardingModel';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 분기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
// QA 빌드 전용 -qaSheet demo: 체험 확인 시트를 연 채로 연다(D-257).
const qaDemoOpen: () => boolean =
  process.env.EXPO_PUBLIC_QA === '1'
    ? () =>
        (require('../../qa/qaScenes') as typeof import('../../qa/qaScenes')).readQaSheet((k) =>
          Settings.get(k),
        ) === 'demo'
    : () => false;

// S-01 온보딩 시작 (Onboarding-1). 정적 화면이라 데이터 의존이 없다.
const VALUE_ROWS: { title: string; sub: string }[] = [
  { title: 'LMS 영상·과제 마감을 하루 전에', sub: '전날 저녁 6시에 한 번만 알려드려요' },
  { title: '학과·학사 공지 중 내 것만', sub: '학년·학과가 맞는 공지만 골라요' },
  { title: '교수님이 말로 바꾼 일정도 바로', sub: '수업 녹음에서 공지만 찾아 확인을 받아요' },
];

export function Start({
  onStart,
  onSkip,
  onDemo,
}: {
  onStart: () => void;
  onSkip: () => void;
  /** 확인 시트에서 체험을 고르면 부른다. RPC와 다음 단계는 호출한 쪽 몫. */
  onDemo: () => Promise<boolean>;
}) {
  const { colors } = useTheme();
  const [sheet, setSheet] = useState(qaDemoOpen);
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
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 24, gap: 24 }}
      >
        <DeletionNotice />

        <ProgressBar step={stepNumber('/onboarding')} total={ONBOARDING_TOTAL} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={30} />
          <Text variant="title2" style={{ fontWeight: '700' }}>
            Labre
          </Text>
        </View>

        <Text variant="title1" accessibilityRole="header">
          {'학교가 한 말 중\n나한테 해당하는 마감만\n먼저 알려드려요'}
        </Text>

        <View style={{ gap: 16 }}>
          {VALUE_ROWS.map((r) => (
            <View key={r.title} style={{ gap: 2 }}>
              <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
                {r.title}
              </Text>
              <Text variant="subhead" style={{ color: colors.fg2 }}>
                {r.sub}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="sectionLabel" style={{ color: colors.fg2, fontWeight: '600' }}>
            이런 알림이 와요
          </Text>
          <Card>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Logo size={38} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
                  [D-1] 회로이론 1주차 강의 영상
                </Text>
                <Text variant="subhead" style={{ color: colors.fg2 }}>
                  지금 · 내일(목) 23:59까지 시청 · 출결 반영
                </Text>
                <Text variant="subhead" style={{ color: colors.accentText, fontWeight: '600' }}>
                  LMS에서 보기 ›
                </Text>
              </View>
            </View>
          </Card>
        </View>

        <View style={{ gap: 8 }}>
          <Button title="시작하기 · 1분" onPress={onStart} />
          <Button variant="ghost" title="이미 쓰고 있어요" onPress={onSkip} />
          <Button variant="ghost" title={DEMO.link} onPress={() => setSheet(true)} />
        </View>
      </ScrollView>
      <BottomSheet
        visible={sheet}
        title={DEMO.sheetTitle}
        action={{ label: DEMO.confirm, disabled: busy, onPress: () => void confirmDemo() }}
        cancelLabel={DEMO.cancel}
        onCancel={() => {
          setSheet(false);
          setDemoError(false);
        }}
      >
        <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
          {demoError ? DEMO.failed : DEMO.sheetBody}
        </Text>
      </BottomSheet>
    </Screen>
  );
}
