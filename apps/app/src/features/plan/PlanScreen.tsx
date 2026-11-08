import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Card, TOUCH_MIN } from '../../components/display';
import { BottomSheet } from '../../components/input';
import { Text, useTheme } from '../../theme';
import { COMPARE, NEXT_PAYMENT, PLUS_PRICE } from './model';
import { usePlan } from './PlanContext';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';

function Mark({ on }: { on: boolean }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="subhead"
      style={{ width: 56, textAlign: 'center', color: on ? colors.fg : colors.fg3 }}
    >
      {on ? <Icon name="check" size={18} color={colors.fg} /> : '–'}
    </Text>
  );
}

export function PlanScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { plan, cancelled, subscribe } = usePlan();
  const [sheet, setSheet] = useState(false);
  const subscribed = plan === 'plus';

  return (
    <Screen tone="grouped">
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: 56, gap: 24 }}
      >
        <View style={{ gap: 8 }}>
          <Text variant="title1" style={{ fontWeight: '800' }} accessibilityRole="header">
            {'무료와 Plus,\n이것만 달라요'}
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            마감 알림은 무료로 전부 받아요. Plus는 교수님이 말로 한 공지까지 챙겨요.
          </Text>
        </View>

        <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: colors.sep,
            }}
          >
            <Text variant="sectionLabel" style={{ flex: 1, color: colors.fg2, fontWeight: '600' }}>
              항목
            </Text>
            <Text
              variant="sectionLabel"
              style={{ width: 56, textAlign: 'center', color: colors.fg2, fontWeight: '600' }}
            >
              무료
            </Text>
            <Text
              variant="sectionLabel"
              style={{ width: 56, textAlign: 'center', color: colors.fg2, fontWeight: '600' }}
            >
              Plus
            </Text>
          </View>
          {COMPARE.map((r, i) => (
            <View
              key={r.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                minHeight: 52,
                borderBottomWidth: i === COMPARE.length - 1 ? 0 : 1,
                borderBottomColor: colors.sep,
                backgroundColor: r.plusOnly ? colors.accentSoft : undefined,
              }}
            >
              <Text
                variant="bodyStrong"
                style={{ flex: 1, fontWeight: r.plusOnly ? '700' : '400' }}
              >
                {r.label}
              </Text>
              <Mark on={r.free} />
              <Mark on={r.plus} />
            </View>
          ))}
        </Card>

        {subscribed && !cancelled ? (
          <Card>
            <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
              {`Plus 사용 중 · 다음 결제 ${NEXT_PAYMENT}`}
            </Text>
          </Card>
        ) : subscribed ? (
          <Card>
            <Text variant="bodyStrong" style={{ fontWeight: '600' }}>
              해지됨 · 4월 1일까지 이용
            </Text>
          </Card>
        ) : (
          <Card style={{ gap: 8 }}>
            <Text variant="headline" style={{ fontWeight: '700' }}>
              {`Plus ${PLUS_PRICE}`}
            </Text>
            <Button title="Plus 시작하기" onPress={() => setSheet(true)} />
            <Text variant="subhead" style={{ color: colors.fg2, textAlign: 'center' }}>
              결제 전 언제든 해지할 수 있어요
            </Text>
          </Card>
        )}

        <Card style={{ gap: 8 }}>
          <Text variant="headline" style={{ fontWeight: '700' }}>
            해지 방법
          </Text>
          <Text variant="body">설정 › 구독 › 구독 해지 한 번이면 끝나요.</Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            남은 기간까지 그대로 써요. 위약금이나 다시 묻는 단계는 없어요.
          </Text>
          <Button variant="ghost" title="구독 설정 열기 ›" onPress={() => router.back()} />
        </Card>
      </ScrollView>

      <BottomSheet
        visible={sheet}
        title="Labre Plus 구독"
        actionLabel="취소"
        onAction={() => setSheet(false)}
      >
        <View style={{ gap: 8, marginBottom: 8 }}>
          <Text variant="body">{`요금 ${PLUS_PRICE}`}</Text>
          <Text variant="body">{`다음 결제 ${NEXT_PAYMENT}`}</Text>
          <Text variant="body">해지 설정 › 구독에서 한 번에</Text>
        </View>
        <Button
          title="구독하기"
          onPress={() => {
            subscribe();
            setSheet(false);
          }}
        />
      </BottomSheet>
    </Screen>
  );
}
