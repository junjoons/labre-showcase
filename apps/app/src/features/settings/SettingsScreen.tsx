import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Button, Card, SectionLabel, TOUCH_MIN } from '../../components/display';
import { GroupRow, Segment, Switch } from '../../components/input';
import { useData } from '../../data';
import type { Profile } from '../../data';
import { useAuth } from '../auth/AuthContext';
import { useOnboarding } from '../onboarding/OnboardingContext';
import { usePlan } from '../plan/PlanContext';
import { Text, useTheme } from '../../theme';
import {
  INTERESTS,
  QUIET_HOURS,
  SOURCES,
  THEME_LABELS,
  sourceStatus,
  subscriptionLine,
  themeAt,
  themeIndex,
  type SourceId,
} from './sections/model';
import { CancelPlusSheet } from './sheets/CancelPlusSheet';
import { EraseDataSheet } from './sheets/EraseDataSheet';
import { BackButton } from '../../components/BackButton';

function Section({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View>
      <SectionLabel>{label}</SectionLabel>
      <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
        {children}
      </Card>
      {note ? (
        <Text size={13} style={{ color: colors.fg2, marginTop: 8, paddingHorizontal: 4 }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

export function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const data = useData();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [connected, setConnected] = useState<Record<SourceId, boolean>>({
    calendar: true,
    dept: true,
    academic: true,
  });
  const [interests, setInterests] = useState([false, false, false, false]);
  const [talk, setTalk] = useState(true);
  const { plan, cancelled, cancel, resume, reset } = usePlan();
  const { reset: resetOnboarding } = useOnboarding();
  const [sheet, setSheet] = useState<'cancel' | 'erase' | null>(null);
  const auth = useAuth();

  useEffect(() => {
    let alive = true;
    data.getProfile().then((p) => alive && setProfile(p));
    return () => {
      alive = false;
    };
  }, [data]);

  const cancelPlus = () => {
    cancel();
    setTalk(false);
    setSheet(null);
  };
  const erase = () => {
    reset();
    resetOnboarding();
    setSheet(null);
    router.replace('/onboarding');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24 }}>
        <View style={{ gap: 4 }}>
          <BackButton />
          <Text size={28} style={{ fontWeight: '700' }} accessibilityRole="header">
            설정
          </Text>
        </View>

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.accent,
            }}
          >
            <Text size={18} style={{ color: colors.accentFg, fontWeight: '700' }}>
              {profile?.name.slice(0, 1) ?? ''}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text size={17} style={{ fontWeight: '600' }}>
              {profile?.name ?? ''}
            </Text>
            <Text size={14} style={{ color: colors.fg2 }}>
              {profile ? `${profile.department} · ${profile.grade}학년` : ''}
            </Text>
          </View>
          <Button
            variant="ghost"
            title="변경"
            onPress={() => router.push('/onboarding/department?from=settings')}
          />
        </Card>

        <Section
          label="연결된 데이터"
          note="읽기만 해요. 해제하면 그 출처의 마감은 더 이상 알려드리지 않아요."
        >
          {SOURCES.map((s) => (
            <GroupRow
              key={s.id}
              label={s.name}
              value={sourceStatus(s, connected[s.id])}
              right={
                <Button
                  variant="ghost"
                  title={connected[s.id] ? '해제' : '다시 연결'}
                  onPress={() => setConnected((c) => ({ ...c, [s.id]: !c[s.id] }))}
                />
              }
            />
          ))}
        </Section>

        <Section
          label="관심 항목"
          note="기본으로는 LMS와 학과 필수 공지만 알려드려요. 켠 항목은 브리핑에 먼저 넣고, 마감이 있을 때만 알림을 보내요."
        >
          {INTERESTS.map((name, i) => (
            <GroupRow
              key={name}
              label={name}
              right={
                <Switch
                  label={name}
                  value={!!interests[i]}
                  onChange={(v) => setInterests((a) => a.map((x, j) => (j === i ? v : x)))}
                />
              }
            />
          ))}
        </Section>

        <Section label="알림" note="주 5건을 넘기지 않아요. 같은 날 마감은 한 번에 묶어 보내요.">
          <GroupRow
            label="하루 전 알림 시각"
            value="18:00"
            right={<Text style={{ color: colors.fg3 }}>›</Text>}
          />
          <GroupRow label="변경 알림" value="확인 즉시 · 8–21시" right={<View />} />
          <GroupRow label="조용한 시간" value={QUIET_HOURS} right={<View />} />
          <GroupRow
            label="카카오 알림톡 Plus"
            right={<Switch label="카카오 알림톡" value={talk} onChange={setTalk} />}
          />
        </Section>

        <Section label="화면">
          <View style={{ padding: 12 }}>
            <Segment
              label="화면 설정"
              options={THEME_LABELS}
              value={themeIndex(mode)}
              onChange={(i) => setMode(themeAt(i))}
            />
          </View>
        </Section>

        <Section label="메모리 편집" note="Labre가 기억하는 내용을 보고 고칠 수 있어요.">
          <GroupRow label="기억한 내용 보기" onPress={() => {}} />
        </Section>

        <Section label="행동 허용 범위" note="미리 허락해 둔 작업만 물어보지 않고 해요.">
          <GroupRow label="LMS 과제 제출은 항상 허용" right={<View />} />
        </Section>

        <Section label="일일 사용량">
          <GroupRow label="오늘 사용량" value="0회" right={<View />} />
        </Section>

        <Section label="계정 금고">
          <GroupRow label="금고" onPress={() => router.push('/vault')} />
        </Section>

        <Section label="구독" note="해지는 여기서 한 번에 할 수 있어요. 위약금은 없어요.">
          <GroupRow
            label="Labre Plus"
            value={plan === 'plus' ? subscriptionLine(cancelled) : '무료'}
            right={<View />}
          />
          <GroupRow label="무료·Plus 비교" onPress={() => router.push('/plan')} />
          <View style={{ padding: 8 }}>
            {plan === 'free' ? (
              <Button title="Plus 시작하기" onPress={() => router.push('/plan')} />
            ) : cancelled ? (
              <Button title="다시 구독하기" onPress={resume} />
            ) : (
              <Button variant="secondary" title="구독 해지" onPress={() => setSheet('cancel')} />
            )}
          </View>
        </Section>

        {auth.required ? (
          <Section
            label="계정"
            note="이 기기에서만 로그아웃해요. 다시 들어오려면 Apple로 로그인해요."
          >
            <GroupRow label="로그아웃" onPress={() => void auth.signOut()} />
          </Section>
        ) : null}

        <Card>
          <Button variant="ghost" title="내 데이터 모두 삭제" onPress={() => setSheet('erase')} />
        </Card>

        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL('mailto:<가림:이메일>')}
          style={{ minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text size={13} style={{ color: colors.fg3 }}>
            Labre 0.1 · 문의하기
          </Text>
        </Pressable>
      </ScrollView>

      <CancelPlusSheet
        visible={sheet === 'cancel'}
        onConfirm={cancelPlus}
        onClose={() => setSheet(null)}
      />
      <EraseDataSheet
        visible={sheet === 'erase'}
        onConfirm={erase}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}
