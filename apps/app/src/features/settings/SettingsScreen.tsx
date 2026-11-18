import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Button, Card, SectionLabel, TOUCH_MIN } from '../../components/display';
import { TopScrim } from '../../components/TopScrim';
import { GroupRow, Segment, Switch } from '../../components/input';
import { useData, useSyncTime } from '../../data';
import type { Profile } from '../../data';
import { useAuth } from '../auth/AuthContext';
import { useConsent } from '../onboarding/ConsentContext';
import { isTester, noticeLinks, TESTER_NOTICE } from '../onboarding/testerNotice';
import { DEMO } from '../onboarding/demo';
import { usePlan } from '../plan/PlanContext';
import { Text, useTheme } from '../../theme';
import {
  INTERESTS,
  memoryHint,
  profileView,
  routinesHint,
  settingsConnectMode,
  SETTINGS_GROUP_ORDER,
  type SettingsGroup,
  QUIET_HOURS,
  THEME_LABELS,
  lmsSyncRow,
  subscriptionLine,
  themeAt,
  themeIndex,
} from './sections/model';
import { CancelPlusSheet } from './sheets/CancelPlusSheet';
import { EraseDataSheet } from './sheets/EraseDataSheet';
import { useAccountDeletion } from './useAccountDeletion';
import { Icon } from '../../components/icons';
import { activeCount } from '../routines/routineModel';

function Section({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View>
      <SectionLabel>{label}</SectionLabel>
      <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
        {/* 행마다 아래 구분선을 그리므로 마지막 선은 카드 밖으로 밀어 잘라 낸다 */}
        <View style={{ marginBottom: -1 }}>{children}</View>
      </Card>
      {note ? (
        <Text variant="footnote" style={{ color: colors.fg2, marginTop: 8, paddingHorizontal: 4 }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면 코드를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const readQaScroll: () => boolean =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaSettingsScene') as typeof import('./qaSettingsScene')).readQaSettingsScroll
    : () => false;

export function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const data = useData();
  const syncedAt = useSyncTime();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  // 행 보조 문구용 수. 모르면 null이라 보조 문구가 없다.
  const [memoryCount, setMemoryCount] = useState<number | null>(null);
  const [routinesOn, setRoutinesOn] = useState<number | null>(null);
  const [interests, setInterests] = useState([false, false, false, false]);
  const { plan, cancelled, cancel, resume } = usePlan();
  const [talk, setTalk] = useState(plan === 'plus');
  const [sheet, setSheet] = useState<'cancel' | 'erase' | null>(null);
  const auth = useAuth();
  const deletion = useAccountDeletion();
  const { consent, save: saveConsent } = useConsent();
  const [consentError, setConsentError] = useState(false);
  // 켜기는 문구를 보여야 하므로 동의 화면으로 간다. 끄기는 바로 철회한다(서버도 새 작업을 거부).
  const toggleConsent = (on: boolean) => {
    setConsentError(false);
    if (on) router.push('/consent');
    else saveConsent(false).catch(() => setConsentError(true));
  };

  useEffect(() => {
    let alive = true;
    data.getProfile().then((p) => alive && setProfile(p));
    data.getMemories().then(
      (o) => alive && setMemoryCount(o.items.length),
      () => undefined,
    );
    data.getRoutines().then(
      (r) => alive && setRoutinesOn(activeCount(r)),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data]);

  // QA 빌드 전용 장면(-qaSettingsScroll 1): 맨 아래로 내린 캡처. 일반 번들에서는 항상 false다.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const qaScroll = useRef(readQaScroll()).current;
  useEffect(() => {
    if (!qaScroll) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 900);
    return () => clearTimeout(t);
  }, [qaScroll]);

  const view = profileView(profile);
  const lms = lmsSyncRow(syncedAt);

  const cancelPlus = () => {
    cancel();
    setTalk(false);
    setSheet(null);
  };
  const erase = () => void deletion.run().then((ok) => ok && setSheet(null));

  const groupsByKey: Record<SettingsGroup, ReactNode> = {
    profile: (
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
          <Text variant="headline" style={{ color: colors.accentFg, fontWeight: '700' }}>
            {view.initial}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="headline" style={{ fontWeight: '600' }}>
            {view.name}
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {view.line}
          </Text>
        </View>
      </Card>
    ),
    connect:
      settingsConnectMode(profile) === 'demo' ? (
        <Section label="체험 모드" note={DEMO.settingsLine}>
          <GroupRow label="체험 자료로 보는 중" right={<View />} />
        </Section>
      ) : (
        <Section label="연결과 보안" note="읽기만 해요.">
          <GroupRow label={lms.name} value={lms.value} stackValue right={<View />} />
          <GroupRow label="금고" onPress={() => router.push('/settings/vault')} />
        </Section>
      ),
    notify: (
      <Section label="알림" note="주 5건을 넘기지 않아요. 같은 날 마감은 한 번에 묶어 보내요.">
        <GroupRow
          label="알림 루틴"
          value={routinesHint(routinesOn)}
          onPress={() => router.push('/settings/routines')}
        />
        <GroupRow
          label="하루 전 알림 시각"
          value="18:00"
          right={<Icon name="chevron-right" size={18} color={colors.fg3} />}
        />
        <GroupRow label="변경 알림" value="확인 즉시 · 8–21시" right={<View />} />
        <GroupRow label="조용한 시간" value={QUIET_HOURS} right={<View />} />
        <GroupRow
          label="카카오 알림톡 Plus"
          right={<Switch label="카카오 알림톡" value={talk} onChange={setTalk} />}
        />
      </Section>
    ),
    memory: (
      <Section label="내 정보">
        <GroupRow
          label="Labre가 기억하는 것"
          value={memoryHint(memoryCount)}
          onPress={() => router.push('/settings/memory')}
        />
      </Section>
    ),
    interests: (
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
    ),
    display: (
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
    ),
    permissions: (
      <Section label="행동 허용 범위" note="미리 허락해 둔 작업만 물어보지 않고 해요.">
        <GroupRow label="LMS 과제 제출은 항상 허용" right={<View />} />
      </Section>
    ),
    usage: (
      <Section label="일일 사용량">
        <GroupRow label="오늘 사용량" value="0회" right={<View />} />
      </Section>
    ),
    aiShare: (
      <Section
        label="AI 데이터 공유"
        note={
          consentError
            ? '철회를 저장하지 못했어요. 다시 시도해 주세요.'
            : '켜 두면 대화와 작업 지시를 Anthropic(Claude)이, 웹 페이지 조작을 내 클라우드 브라우저(Kernel, 미국)가 처리해요. 끄면 새 작업을 보내지 않아요.'
        }
      >
        <GroupRow
          label="AI 데이터 공유"
          value={consent ? `동의함 · ${consent.version}` : '꺼짐'}
          right={
            <Switch label="AI 데이터 공유" value={consent !== null} onChange={toggleConsent} />
          }
        />
      </Section>
    ),
    tester: isTester() ? (
      <Section label="테스트" note={TESTER_NOTICE.feedbackHint}>
        {noticeLinks().feedback ? (
          <GroupRow
            label={TESTER_NOTICE.feedbackLink}
            onPress={() => void Linking.openURL(noticeLinks().feedback as string)}
          />
        ) : null}
        <GroupRow label="테스트 안내 다시 보기" onPress={() => router.push('/tester-notice')} />
      </Section>
    ) : null,
    subscription: (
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
            <Button variant="destructive" title="구독 해지" onPress={() => setSheet('cancel')} />
          )}
        </View>
      </Section>
    ),
    erase: (
      <Card>
        <Button
          variant="destructive"
          title="내 데이터 모두 삭제"
          onPress={() => setSheet('erase')}
        />
      </Card>
    ),
    account: auth.required ? (
      <Section label="계정" note="이 기기에서만 로그아웃해요. 다시 들어오려면 Apple로 로그인해요.">
        <GroupRow label="로그아웃" destructive onPress={() => void auth.signOut()} />
      </Section>
    ) : null,
  };

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.grouped }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, paddingTop: 6, gap: 24 }}
      >
        <View style={{ gap: 4 }}>
          <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
            설정
          </Text>
        </View>

        {SETTINGS_GROUP_ORDER.map((g) =>
          groupsByKey[g] ? <View key={g}>{groupsByKey[g]}</View> : null,
        )}

        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL('mailto:<가림:이메일>')}
          style={{ minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="subhead" style={{ color: colors.fg3 }}>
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
        busy={deletion.busy}
        error={deletion.error}
        onConfirm={erase}
        onClose={() => {
          deletion.clearError();
          setSheet(null);
        }}
      />
      <TopScrim tone="grouped" />
    </>
  );
}
