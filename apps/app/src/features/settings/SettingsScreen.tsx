import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, Settings, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Group, TAB_TITLE_VARIANT, TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { TopScrim } from '../../components/TopScrim';
import { GroupRow, Segment, Switch } from '../../components/input';
import { useData, useSyncTime } from '../../data';
import type { Profile } from '../../data';
import { useAuth } from '../auth/AuthContext';
import { useConsent } from '../onboarding/ConsentContext';
import { isTester, noticeLinks, TESTER_NOTICE } from '../onboarding/testerNotice';
import { SPACE, Text, useTheme } from '../../theme';
import { SiteStack } from '../accounts/SiteIcon';
import {
  accountsRowView,
  aiShareNote,
  DEMO_NOTE,
  memoryHint,
  profileView,
  routinesHint,
  settingsConnectMode,
  SETTINGS_GROUP_ORDER,
  SETTINGS_ROWS as R,
  type AccountsRowView,
  type SettingsGroup,
  THEME_LABELS,
  lmsSyncRow,
  themeAt,
  themeIndex,
} from './sections/model';
import type { VaultItemRecord } from '../../data/vault';
import { useVault } from '../vault/vaultRuntime';
import type { QaAccountsRowInput } from './qaSettingsScene';
import { EraseDataSheet } from './sheets/EraseDataSheet';
import { UsageCard } from './UsageCard';
import { useAccountDeletion } from './useAccountDeletion';
import { activeCount } from '../routines/routineModel';
import { TAB_BAR_CLEARANCE } from '../nav/routes';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면 코드를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const readQaScroll: () => boolean =
  process.env.EXPO_PUBLIC_QA === '1'
    ? () =>
        (require('./qaSettingsScene') as typeof import('./qaSettingsScene')).readQaSettingsScroll(
          (k) => Settings.get(k),
        )
    : () => false;
const readQaScrollY: () => number =
  process.env.EXPO_PUBLIC_QA === '1'
    ? () =>
        (require('./qaSettingsScene') as typeof import('./qaSettingsScene')).readQaSettingsScrollY(
          (k) => Settings.get(k),
        )
    : () => 0;
const readQaAccountsRowInput: () => QaAccountsRowInput | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? () => {
        const qa = require('./qaSettingsScene') as typeof import('./qaSettingsScene');
        const scene = qa.readQaAccountsRow((k) => Settings.get(k));
        return scene ? qa.qaAccountsRowInput(scene) : null;
      }
    : () => null;
// QA 빌드 전용 -qaSheet erase: '내 데이터 모두 삭제' 시트를 연 채로 연다(D-257).
const qaEraseOpen: () => boolean =
  process.env.EXPO_PUBLIC_QA === '1'
    ? () =>
        (require('../../qa/qaScenes') as typeof import('../../qa/qaScenes')).readQaSheet((k) =>
          Settings.get(k),
        ) === 'erase'
    : () => false;

// 공용 icons.tsx에 없는 열쇠 선 아이콘(24×24 격자). 공용 파일은 고치지 않고 여기 둔다.
function KeyIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={16.5} cy={7.5} r={1} fill={color} />
    </Svg>
  );
}

/**
 * 설정 '연결된 계정' 줄(D-616, 시안 A1).
 * 공용 GroupRow는 고치지 않고 이 파일 안에서 감싼다: 열쇠 22(fg2), 이름 17/600, 아래 보조 14(줄 19), 오른쪽 SiteStack + 쉐브론.
 */
function AccountsSettingsRow({
  label,
  view,
  onPress,
}: {
  label: string;
  view: AccountsRowView;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const subColor =
    view.tone === 'changed' ? colors.chgFg : view.tone === 'check' ? colors.chkFg : colors.fg2;
  const subWeight = view.tone === 'secondary' ? '400' : '600';

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={view.text ? `${label}, ${view.text}` : label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'stretch',
        minHeight: 66,
        paddingLeft: 18,
        backgroundColor: pressed ? colors.fill : undefined,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        accessibilityElementsHidden
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          width: 22,
          marginRight: 14,
          flexShrink: 0,
        }}
      >
        <KeyIcon size={22} color={colors.fg2} />
      </View>
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: SPACE.m,
          minHeight: 66,
          paddingVertical: SPACE.m,
          paddingRight: 18,
          borderBottomWidth: 1,
          borderBottomColor: colors.sep,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
          <Text variant="chatBodyStrong" style={{ lineHeight: 22, color: colors.fg }}>
            {label}
          </Text>
          {view.text ? (
            <Text
              variant="footnote"
              style={{ lineHeight: 19, color: subColor, fontWeight: subWeight }}
            >
              {view.text}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACE.s,
            flexShrink: 0,
          }}
        >
          {view.siteKeys.length > 0 ? <SiteStack sites={view.siteKeys} /> : null}
          <Icon name="chevron-right" size={16} color={colors.fg3} />
        </View>
      </View>
    </Pressable>
  );
}

interface VaultRowState {
  items: VaultItemRecord[] | null;
  hints: Record<string, string>;
  stoppedAt: string | null;
  nowMs: number;
}

export function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const data = useData();
  const syncedAt = useSyncTime();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  // 행 보조 문구용 수. 모르면 null이라 보조 문구가 없다.
  const [memoryCount, setMemoryCount] = useState<number | null>(null);
  const [routinesOn, setRoutinesOn] = useState<number | null>(null);
  // 연결된 계정 줄 상태. 금고가 묶이지 않았거나 읽지 못하면 items가 null이라 보조 글이 없다(D-616).
  // 이 화면은 비밀·키·Face ID를 읽지 않는다(읽기 전용 목록·멈춘 시각·아이디 힌트만).
  const bound = useVault();
  const qaAccounts = useRef(readQaAccountsRowInput()).current;
  const [vaultState, setVaultState] = useState<VaultRowState>(() => ({
    items: null,
    hints: {},
    stoppedAt: null,
    nowMs: Date.now(),
  }));
  const [sheet, setSheet] = useState<'erase' | null>(() => (qaEraseOpen() ? 'erase' : null));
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

  // 연결된 계정 화면에서 계정을 바꾸고 돌아오면 바로 보이도록 화면에 들어올 때마다 다시 읽는다.
  useFocusEffect(
    useCallback(() => {
      if (qaAccounts) return undefined;
      let alive = true;
      const clear = () =>
        setVaultState({ items: null, hints: {}, stoppedAt: null, nowMs: Date.now() });
      if (!bound) {
        clear();
        return undefined;
      }
      const service = bound.service;
      const readStoppedAt =
        typeof service.getStoppedAt === 'function'
          ? service.getStoppedAt().catch(() => null)
          : Promise.resolve(null);
      const readHints =
        typeof service.getIdHints === 'function'
          ? service.getIdHints().catch(() => ({}))
          : Promise.resolve({});
      Promise.all([service.listItems(), readStoppedAt, readHints]).then(
        ([items, stoppedAt, hints]) => {
          if (alive) setVaultState({ items, hints, stoppedAt, nowMs: Date.now() });
        },
        () => {
          if (alive) clear();
        },
      );
      return () => {
        alive = false;
      };
    }, [bound, qaAccounts]),
  );

  // QA 빌드 전용 장면(-qaSettingsScroll 1): 맨 아래로 내린 캡처. 일반 번들에서는 항상 false다.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const qaScroll = useRef(readQaScroll()).current;
  const qaScrollY = useRef(readQaScrollY()).current;
  useEffect(() => {
    if (!qaScroll && !qaScrollY) return;
    const t = setTimeout(() => {
      if (qaScroll) scrollRef.current?.scrollToEnd({ animated: false });
      else scrollRef.current?.scrollTo({ y: qaScrollY, animated: false });
    }, 900);
    return () => clearTimeout(t);
  }, [qaScroll, qaScrollY]);

  const view = profileView(profile);
  const lms = lmsSyncRow(syncedAt);
  const accountsRow = qaAccounts
    ? accountsRowView(qaAccounts.items, {
        hints: qaAccounts.hints,
        stoppedAt: qaAccounts.stoppedAt,
        nowMs: qaAccounts.nowMs,
      })
    : accountsRowView(vaultState.items, {
        hints: vaultState.hints,
        stoppedAt: vaultState.stoppedAt,
        nowMs: vaultState.nowMs,
      });

  const erase = () => void deletion.run().then((ok) => ok && setSheet(null));

  // 시안 settings-v1의 설정 첫 화면(D-259). 줄마다 선 아이콘, 빨강은 내 데이터 모두 삭제 줄뿐.
  const groupsByKey: Record<SettingsGroup, ReactNode> = {
    profile: (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View
          style={{
            width: view.named ? 52 : 42,
            height: view.named ? 52 : 42,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
          }}
        >
          <Text
            variant={view.named ? 'title2' : 'statusLine'}
            style={{ color: colors.accentFg, fontWeight: '700' }}
          >
            {view.initial}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{view.name}</Text>
          {view.line ? (
            <Text variant="meta" style={{ color: colors.fg2 }}>
              {view.line}
            </Text>
          ) : null}
        </View>
      </View>
    ),
    usage: <UsageCard />,
    connect:
      settingsConnectMode(profile) === 'demo' ? (
        <Group label="체험 모드" note={DEMO_NOTE}>
          <GroupRow {...R.demo[0]} />
        </Group>
      ) : (
        <Group label="연결과 보안">
          <GroupRow {...R.connect[0]} value={lms.value} stackValue />
          <AccountsSettingsRow
            label={R.connect[1].label}
            view={accountsRow}
            onPress={() => router.push('/settings/vault')}
          />
        </Group>
      ),
    notifyMemory: (
      <Group label="알림과 기억">
        <GroupRow
          {...R.notifyMemory[0]}
          value={routinesHint(routinesOn)}
          onPress={() => router.push('/settings/routines')}
        />
        <GroupRow
          {...R.notifyMemory[1]}
          value={memoryHint(memoryCount)}
          onPress={() => router.push('/settings/memory')}
        />
      </Group>
    ),
    display: (
      <Group label="화면">
        <GroupRow
          {...R.display[0]}
          right={
            <View style={{ width: 196 }}>
              <Segment
                label="테마"
                options={THEME_LABELS}
                value={themeIndex(mode)}
                onChange={(i) => setMode(themeAt(i))}
              />
            </View>
          }
        />
      </Group>
    ),
    data: (
      <Group
        label="데이터"
        note={
          consentError
            ? '철회를 저장하지 못했어요. 다시 시도해 주세요.'
            : aiShareNote(consent !== null)
        }
      >
        <GroupRow
          {...R.data[0]}
          right={
            <Switch label="AI 데이터 공유" value={consent !== null} onChange={toggleConsent} />
          }
        />
      </Group>
    ),
    tester: isTester() ? (
      <Group label="테스트" note={TESTER_NOTICE.feedbackHint}>
        {noticeLinks().feedback ? (
          <GroupRow
            {...R.tester[0]}
            onPress={() => void Linking.openURL(noticeLinks().feedback as string)}
          />
        ) : null}
        <GroupRow {...R.tester[1]} onPress={() => router.push('/tester-notice')} />
      </Group>
    ) : null,
    // 목록 속 위험 동작은 빨간 글자 줄(D-258). 빨강 채움 버튼은 확인 시트의 마지막 한 번에만 쓴다.
    // 로그아웃은 보통 글자 동작 줄이다(위험 동작이 아니다). 로그인이 필요 없는 빌드에는 로그아웃 줄이 없다.
    account: (
      <Group label="계정" note={auth.required ? '로그아웃은 이 기기에서만 돼요.' : undefined}>
        {auth.required ? (
          <GroupRow {...R.account[0]} action onPress={() => void auth.signOut()} />
        ) : null}
        <GroupRow {...R.account[1]} tone="danger" onPress={() => setSheet('erase')} />
      </Group>
    ),
  };

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.grouped }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: 20,
          paddingTop: 6,
          paddingBottom: TAB_BAR_CLEARANCE + 4,
          gap: 28,
        }}
      >
        <View style={{ gap: 18 }}>
          <Text variant={TAB_TITLE_VARIANT} accessibilityRole="header">
            설정
          </Text>
          {groupsByKey.profile}
        </View>

        {SETTINGS_GROUP_ORDER.map((g) =>
          g !== 'profile' && groupsByKey[g] ? <View key={g}>{groupsByKey[g]}</View> : null,
        )}

        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL('mailto:<가림:이메일>')}
          style={{ minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="meta" style={{ color: colors.fg3 }}>
            Labre 0.1 · 문의하기
          </Text>
        </Pressable>
      </ScrollView>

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
