import { Pressable, ScrollView, View } from 'react-native';
import { ProgressBar } from '../../components/input';
import { Card, TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';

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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 24 }}
    >
      <ProgressBar step={1} total={3} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: colors.accent }}
        />
        <Text size={20} style={{ fontWeight: '700' }}>
          Labre
        </Text>
      </View>

      <Text size={29} style={{ fontWeight: '700', lineHeight: 38 }} accessibilityRole="header">
        {'학교가 한 말 중\n나한테 해당하는 마감만\n먼저 알려드려요'}
      </Text>

      <View style={{ gap: 16 }}>
        {VALUE_ROWS.map((r) => (
          <View key={r.title} style={{ gap: 2 }}>
            <Text size={16} style={{ fontWeight: '600' }}>
              {r.title}
            </Text>
            <Text size={14} style={{ color: colors.fg2 }}>
              {r.sub}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 8 }}>
        <Text size={13} style={{ color: colors.fg2, fontWeight: '600' }}>
          이런 알림이 와요
        </Text>
        <Card>
          <View style={{ gap: 4 }}>
            <Text size={15} style={{ fontWeight: '600' }}>
              [D-1] 회로이론 1주차 강의 영상
            </Text>
            <Text size={13} style={{ color: colors.fg2 }}>
              지금 · 내일(목) 23:59까지 시청 · 출결 반영
            </Text>
            <Text size={13} style={{ color: colors.accentText, fontWeight: '600' }}>
              LMS에서 보기 ›
            </Text>
          </View>
        </Card>
      </View>

      <Text size={13} style={{ color: colors.fg2 }} accessibilityLabel={LOCK_NOTE}>
        {LOCK_NOTE}
      </Text>

      <View style={{ gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="시작하기, 1분"
          onPress={onStart}
          style={{
            minHeight: 52,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
          }}
        >
          <Text size={17} style={{ color: colors.accentFg, fontWeight: '600' }}>
            시작하기 · 1분
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="이미 쓰고 있어요"
          onPress={onSkip}
          style={{
            minHeight: Math.max(44, TOUCH_MIN),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text size={15} style={{ color: colors.accentText, fontWeight: '600' }}>
            이미 쓰고 있어요
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
