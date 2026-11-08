import { ScrollView, View } from 'react-native';
import { ProgressBar } from '../../components/input';
import { Button, Card } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { Logo } from '../../components/Logo';
import { Screen } from '../../components/Screen';

// S-01 온보딩 시작 (Onboarding-1). 정적 화면이라 데이터 의존이 없다.
const VALUE_ROWS: { title: string; sub: string }[] = [
  { title: 'LMS 영상·과제 마감을 하루 전에', sub: '전날 저녁 6시에 한 번만 알려드려요' },
  { title: '학과·학사 공지 중 내 것만', sub: '학년·학과가 맞는 공지만 골라요' },
  { title: '교수님이 말로 바꾼 일정도 바로', sub: '수업 녹음에서 공지만 찾아 확인을 받아요' },
];

// DECISIONS 스펙 충돌 해석: 잠금 안내는 이 문구를 쓴다. "Labre도 못 본다"는 쓰지 않는다.
const LOCK_NOTE =
  '비밀번호는 기기에서 암호화돼요. AI는 절대 볼 수 없고, 등록한 사이트에 입력할 때만 보안 입력기가 풀어요';

export function Start({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const { colors } = useTheme();
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingTop: 24, gap: 24 }}
      >
        <ProgressBar step={1} total={3} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={30} />
          <Text variant="title2" style={{ fontWeight: '700' }}>
            Labre
          </Text>
        </View>

        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 38 }}
          accessibilityRole="header"
        >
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

        <Text variant="subhead" style={{ color: colors.fg2 }} accessibilityLabel={LOCK_NOTE}>
          {LOCK_NOTE}
        </Text>

        <View style={{ gap: 8 }}>
          <Button large title="시작하기 · 1분" onPress={onStart} />
          <Button variant="ghost" title="이미 쓰고 있어요" onPress={onSkip} />
        </View>
      </ScrollView>
    </Screen>
  );
}
