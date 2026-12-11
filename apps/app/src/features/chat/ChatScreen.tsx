import * as DocumentPicker from 'expo-document-picker';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ProviderProps,
  type ReactNode,
} from 'react';
import {
  type FlatList,
  Pressable,
  Settings,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Text, useReduceMotion, useTheme } from '../../theme';
import { SECRET_REPLY } from '../../../../../services/worker/src/interaction/secret';
import { SecretBlockedError, SupabaseProvider, useData, useDemoState } from '../../data';
import { MOCK_DONE_ID } from '../../data/mockLecture';
import type { ChatFile } from '../../data/supabase/chatTypes';
import {
  activeTaskId,
  buildLive,
  dockApproval,
  focusTarget,
  isTyping,
  nextOfferExpiry,
  tabBarHidden,
  taskStatusLine,
  type LiveItem,
} from './liveModel';
import { useHideTabBar } from './tabBarVisibility';
import { useExpiryTick, useLiveChat } from './useLiveChat';
import { useWelcomeWait, welcomeWaitOn } from './welcomeWait';
import { answer } from './answer';
import { ApprovalCard } from './cards/ApprovalCard';
import { BriefingCard } from './cards/BriefingCard';
import { CheckCard } from './cards/CheckCard';
import { DeadlineCard } from './cards/DeadlineCard';
import { HandoffCard } from './cards/HandoffCard';
import { LectureCard } from './cards/LectureCard';
import { ResultCard } from './cards/ResultCard';
import { TaskCard } from './cards/TaskCard';
import { approvalReply, type ApprovalScope } from './cards/taskCardModel';
import { Bubble, DateDivider, SystemChip } from './Bubble';
import { connectedSiteKeysOf } from './accountPickerModel';
import { Composer } from './Composer';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  adoptTypingSlot,
  applyAliases,
  applyPending,
  dropPending,
  isFresh,
  newPending,
  nextFresh,
  reuseItems,
  scrollPlan,
  statusLineIds,
  typingId,
  type FreshState,
  type Pending,
} from './chatMotion';
import {
  LiveRow,
  type RowActions,
  type SchoolLoginActions,
  type SchoolLoginTarget,
} from './LiveRow';
import { connectedSitesOf, createLoginResultSender, itemForCard } from './loginCardData';
import { accountCallMessage, callAccountCard } from './accountCall';
import type { AccountCardTarget } from './accountPickerModel';
import { usePasswordFix } from './passwordFix';
import { RecoveryCodeSheet } from '../accounts/sheets';
import { LIST_LAYOUT, MotionRow, ReduceMotionContext } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stickyTranslateY } from './composerLogic';
import { cardFocus } from './cardFocus';
import { useKeyboardFrame, useKeyboardTarget } from './useKeyboardFrame';
import { liveHref } from '../live/liveAccess';
import { needsConsent } from '../onboarding/consent';
import { useConsent } from '../onboarding/ConsentContext';
import { SETTINGS_HREF } from '../nav/routes';
import type { VaultItemRecord } from '../../data/vault';
import { schoolAccountOf } from '../vault/useSchoolLoginSave';
import { useAccountConnect, type ConnectTarget } from '../vault/useAccountConnect';
import { useVault } from '../vault/vaultRuntime';
import { headerSubtitle, weekSummary } from '../week/remaining';
import { GlassChip } from '../../components/glass';
import { Logo } from '../../components/Logo';
import { Screen } from '../../components/Screen';
import { TopEdge } from '../../components/TopEdge';
import { BottomEdge } from '../../components/BottomEdge';
import { ScrollEdgeOff } from '../../../modules/labre-scroll-edge';
import { CAPSULE_H } from './composerLogic';
import { TITLE_BAR, titleChipMaxWidth, titleChipModel } from './titleChip';
import { REST_LINE } from './restNotice';
import { useRest } from './useRest';
import { combineCapsule, stepsCapsule, type CapsuleState } from './steps/stepsCapsule';
import { StepsNowContext } from './steps/stepsClock';
import { stepEasing } from './steps/stepsEasing';
import { toggleSettleMs } from './steps/stepsMotion';
import { STEP_CAPSULE, stepCapsuleColors } from './steps/stepTokens';
import { useStepsOpen } from './steps/useStepsOpen';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 픽스처를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

// QA 빌드에서만 고정 대화(와 움직임 장면)를 그린다. 상수 분기라 일반 번들에서는 require가 빠진다.
const useQaChat: (get: (key: string) => unknown) => import('./qaChatFixture').QaChat | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaChatFixture') as typeof import('./qaChatFixture')).useQaChat
    : () => null;

const QaLastLink: () => ReactNode =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./QaLastLink') as typeof import('./QaLastLink')).QaLastLink
    : () => null;

// D-565 -qaStepsFixture 장면이면 카드 시계(D-day)도 시안 기준일로 고정한다. 일반 번들에서는 StepsNowContext 그대로.
const StepsNowProvider: FC<ProviderProps<number | null>> =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./QaClock') as typeof import('./QaClock')).QaStepsNowProvider
    : StepsNowContext.Provider;

// D-626 QA 빌드 전용: -qaChatAccounts 1 이면 목 대화에서도 + 메뉴 '계정 연결'을 열고 부른 카드·결과 행을 대화에 붙인다.
const qaAccountRows: typeof import('./qaAccountRows') | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaAccountRows') as typeof import('./qaAccountRows'))
    : null;

const keyOf = (i: { id: string }) => i.id;
const Separator = () => <View style={{ height: 8 }} />;
/** 제목 칩 영역의 처음 높이 추정값(첫 측정 전). 실제 높이는 onLayout으로 잰다 */
const HEADER_GUESS = TITLE_BAR.padTop + TITLE_BAR.chipH + TITLE_BAR.padBottom;
/** 입력창 묶음(투명, 목록 위에 뜸)의 처음 높이 추정값: 위 12 + 캡슐 + 아래 12 + 안전 영역(탭 바 포함). 실제 높이는 onLayout으로 잰다 */
const bottomGuess = (safeBottom: number) => 12 + CAPSULE_H + 12 + safeBottom;
/** 제목 칩 양옆 칸. 두 칸의 좌우 여백 합이 같아서(16+6) 칩이 화면 가로 가운데에 온다(D-159, D-548). */
const SIDE_LEFT = {
  flex: 1,
  paddingLeft: STEP_CAPSULE.rightMargin,
  paddingRight: STEP_CAPSULE.minGap,
} as const;
const SIDE_RIGHT = {
  flex: 1,
  paddingLeft: STEP_CAPSULE.minGap,
  paddingRight: STEP_CAPSULE.rightMargin,
  alignItems: 'flex-end',
} as const;
/** 목록을 감싸는 뷰: 가장자리 효과를 끄는 네이티브 뷰, 없으면(옛 앱) 그냥 View */
const EdgeWrap = ScrollEdgeOff ?? View;
type RowItem = ChatItem | LiveItem;

export type CardKind =
  'briefing' | 'lecture' | 'check' | 'd1' | 'task' | 'approval' | 'handoff' | 'result';

export type ChatItem =
  | { id: string; kind: 'date'; label: string }
  | { id: string; kind: 'chip'; label: string }
  | { id: string; kind: 'me' | 'labre'; text: string; time?: string }
  | { id: string; kind: 'card'; card: CardKind };

// 카드는 kind별 렌더 맵으로 끼운다. 카드 슬라이스가 이 맵을 채운다.
export type CardRenderers = Partial<Record<CardKind, () => ReactNode>>;

export const INITIAL: ChatItem[] = [
  { id: 'd1', kind: 'date', label: '3월 2일 월요일' },
  { id: 'm1', kind: 'labre', text: '한양 님, 좋은 아침이에요. 이번 주 마감은 3건이에요.' },
  { id: 'c1', kind: 'card', card: 'briefing' },
  { id: 'm2', kind: 'me', text: '수강정정은 어디서 해요?', time: '오전 8:30' },
  {
    id: 'm3',
    kind: 'labre',
    text: '수강신청 사이트에서 해요. 3/6(금) 오후 5시에 닫혀요.',
    time: '오전 8:41',
  },
  { id: 'd2', kind: 'date', label: '오늘 · 3월 4일 수요일' },
  { id: 's1', kind: 'chip', label: '회로이론 수업 녹음 10:30–11:45' },
  {
    id: 'm4',
    kind: 'labre',
    text: '회로이론 수업 정리가 끝났어요. 말씀하신 일정은 확인하고 등록해 주세요.',
  },
  { id: 'c2', kind: 'card', card: 'lecture' },
  {
    id: 'm5',
    kind: 'labre',
    text: '해당되는지 확실하지 않은 공지가 1건 있어요.',
    time: '오전 11:46',
  },
  { id: 'c3', kind: 'card', card: 'check' },
  { id: 'c4', kind: 'card', card: 'd1' },
  { id: 'm6', kind: 'labre', text: '맡겨 주신 교내장학 신청을 진행하고 있어요.' },
  { id: 'c5', kind: 'card', card: 'task' },
  { id: 'c6', kind: 'card', card: 'approval' },
  { id: 'c7', kind: 'card', card: 'handoff' },
  { id: 'c8', kind: 'card', card: 'result' },
];

// 작업 카드 목 데이터. 에이전트 작업이 앱에 붙기 전까지 대화 스레드에서 흐름을 보여 준다.
const MOCK_TASK = { title: '교내장학 신청', line: taskStatusLine(false) };
const MOCK_APPROVAL = {
  what: '교내장학 신청서 제출',
  where: '학과 장학 신청 페이지',
  values: [
    { label: '학과', value: '융합전자공학부' },
    { label: '구분', value: '성적우수' },
  ],
};
const MOCK_HANDOFF = {
  reason: '보안 문자는 직접 입력해 주세요',
  phase: 'requested' as const,
  remainingSec: 272,
};
const MOCK_RESULT = {
  plain: true,
  title: '교내장학 신청을 접수했어요',
  receiptNo: 'S-0000',
  sourceUrl: 'https://dept.example.com/notice/2',
};

const QA_MOCK_IDS: Record<string, string[]> = {
  deadline: ['m1', 'c1', 'c4'],
  status: ['m3', 'm6', 'c5'],
  lecture: ['s1', 'm4', 'c2'],
};
function qaMockThread(name: string): ChatItem[] {
  const ids = QA_MOCK_IDS[name];
  return ids ? INITIAL.filter((i) => ids.includes(i.id)) : INITIAL;
}

export const DEFAULT_CARDS: CardRenderers = {
  briefing: () => <BriefingCard />,
  lecture: () => <LectureCard recordingId={MOCK_DONE_ID} />,
  check: () => <CheckCard />,
  d1: () => <DeadlineCard />,
};

/**
 * 위쪽 오른쪽 캡슐('작업 중'·'확인 필요', D-548). 처음 나타날 때만 크기 .92→1·투명도 0→1 0.3초(동작 줄이기면 바로).
 * 유리는 기존 GlassChip 그대로 두고, '확인 필요'일 때만 그 위에 78% 옅은 딱지 색을 얹는다.
 */
function TopCapsule({
  capsule,
  reduce,
  onOpenLive,
  onScrollTo,
}: {
  capsule: Exclude<CapsuleState, { kind: 'none' }>;
  reduce: boolean;
  onOpenLive: (taskId: string) => void;
  onScrollTo: (id: string) => void;
}) {
  const { colors, scheme } = useTheme();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      p.value = 1;
      return;
    }
    const m = STEP_CAPSULE.enter;
    p.value = withTiming(1, { duration: m.durationMs, easing: stepEasing(m.curve) });
  }, [reduce, p]);
  const enterStyle = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [
      { scale: STEP_CAPSULE.enter.fromScale + (1 - STEP_CAPSULE.enter.fromScale) * p.value },
    ],
  }));

  const isCheck = capsule.kind === 'check';
  const checkColors = isCheck ? stepCapsuleColors(scheme, capsule.tone ?? 'chg') : null;
  const fg = checkColors ? checkColors.fg : colors.fg;
  const pad = isCheck ? STEP_CAPSULE.check : STEP_CAPSULE.working;
  const a11yLabel = isCheck
    ? '확인 필요, 한 일로 이동'
    : capsule.taskId
      ? '작업 중, 라이브 뷰 열기'
      : '작업 중, 한 일로 이동';
  const onPress = () => {
    if (capsule.kind === 'working' && capsule.taskId) {
      onOpenLive(capsule.taskId);
    } else if (capsule.targetId) {
      onScrollTo(capsule.targetId);
    }
  };

  return (
    <Animated.View style={enterStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        onPress={onPress}
        hitSlop={STEP_CAPSULE.hit}
      >
        <GlassChip
          interactive
          style={{
            minHeight: STEP_CAPSULE.height,
            borderRadius: STEP_CAPSULE.radius,
            paddingLeft: pad.padLeft,
            paddingRight: pad.padRight,
          }}
        >
          {checkColors ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { borderRadius: STEP_CAPSULE.radius, backgroundColor: checkColors.bg },
              ]}
            />
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: pad.gap }}>
            <View
              style={{
                width: STEP_CAPSULE.dot,
                height: STEP_CAPSULE.dot,
                borderRadius: STEP_CAPSULE.dot / 2,
                backgroundColor: fg,
              }}
            />
            <Text
              variant="footnote"
              style={{
                color: fg,
                fontSize: STEP_CAPSULE.size,
                fontWeight: STEP_CAPSULE.weight,
                lineHeight: STEP_CAPSULE.leading,
              }}
              numberOfLines={1}
            >
              {isCheck ? '확인 필요' : '작업 중'}
            </Text>
          </View>
        </GlassChip>
      </Pressable>
    </Animated.View>
  );
}

export function ChatScreen({ cards = DEFAULT_CARDS }: { cards?: CardRenderers }) {
  const { colors } = useTheme();
  const router = useRouter();
  const keyboard = useKeyboardFrame();
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();
  // 카드 칸(아이디·비밀번호) 초점(D-622). 키보드가 올라온 채 칸에 초점이면 입력창·탭 바를 숨기고 카드를 키보드 바로 위에 둔다.
  const [cardFieldFocused, setCardFieldFocused] = useState(false);
  const cardButtonMeasure = useRef<(() => Promise<number>) | null>(null);
  const keyboardTarget = useKeyboardTarget();
  // 목록·입력창 전체를 하나로 묶어 키보드와 같은 프레임으로 변환(translateY)만 한다. 키보드가 움직이는 동안 레이아웃은 바뀌지 않는다.
  // 위로 밀려 나간 부분은 헤더 아래 영역에서 잘려, 뒤집힌 목록의 마지막 메시지가 입력창 위에 붙은 채 올라간다.
  // 카드 칸 초점이면 이동 대신 목록 아래 여백(cardFocus)으로 카드를 키보드 위에 둔다.
  const cardLift = cardFieldFocused && keyboardTarget > 0;
  const shellStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: cardLift ? 0 : stickyTranslateY(keyboard.height.value, insets.bottom),
      },
    ],
  }));
  // QA 빌드 전용: -qaMock deadline|status|lecture 는 목 대화에서 마감 카드·상태 안내 말풍선 장면만 남긴다(정지 캡처용).
  const [items, setItems] = useState<ChatItem[]>(() =>
    process.env.EXPO_PUBLIC_QA === '1'
      ? qaMockThread(String(Settings.get('qaMock') ?? ''))
      : INITIAL,
  );
  const reduce = useReduceMotion();
  const routerRef = useRef(router);
  routerRef.current = router;

  const data = useData();
  // 헤더 부제: /week와 같은 주간 데이터로 센다. 읽는 중이거나 남은 마감이 없으면 줄을 숨긴다.
  const [subtitle, setSubtitle] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    weekSummary((s) => data.getWeek(s), data.now()).then(
      (s) => alive && setSubtitle(headerSubtitle(s)),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data]);
  const live = data instanceof SupabaseProvider ? data : null;
  const liveSnap = useLiveChat(data);
  const isFocused = useIsFocused();
  const resting = useRest(data, isFocused);
  // QA 빌드 전용: launch arg로 고정 대화(Markdown 답변, 카드 뒤 새 메시지)와 움직임 장면을 그린다.
  const qa = useQaChat((k) => Settings.get(k));
  const qaRef = useRef(qa);
  qaRef.current = qa;
  const [qaAccounts] = useState(
    () => qaAccountRows !== null && qa !== null && String(Settings.get('qaChatAccounts')) === '1',
  );
  const snap = qa?.snap ?? liveSnap;
  const liveView = live !== null || qa !== null;
  // QA 빌드 전용: -qaAttached 1 이면 첨부가 이미 있는 상태로 연다(정지 캡처용). 일반 번들에는 상수 분기로 빠진다.
  const [pending, setPending] = useState<ChatFile | null>(() =>
    process.env.EXPO_PUBLIC_QA === '1' && Settings.get('qaAttached')
      ? {
          name: String(Settings.get('qaAttachName') ?? 'memo.txt'),
          bytes: new Uint8Array(),
          mimeType: 'text/plain',
        }
      : null,
  );
  const [headerH, setHeaderH] = useState(() => insets.top + HEADER_GUESS);
  const demoState = useDemoState();
  const demo = demoState === true;
  const chip = titleChipModel(subtitle, demo);
  // 목록은 화면 끝까지 깔리고 입력창·탭 바가 그 위에 뜬다(D-159). 뒤집힌 목록이라 paddingTop이 화면 아래쪽 여백:
  // 입력창 묶음 높이만큼 비워 마지막 말풍선이 캡슐 위 16pt에 선다.
  // 가장자리 효과를 끄는 네이티브 뷰가 없는 옛 앱이면 목록을 탭 바 위에서 끊는다(겹치면 목록 전체가 흐려짐).
  const listCut = ScrollEdgeOff ? 0 : insets.bottom;
  const [bottomH, setBottomH] = useState(() => bottomGuess(insets.bottom));
  // 뒤집힌 목록의 paddingTop이 맨 아래 여백: 평상시 입력창 + 탭 바 + 12, 카드 칸 초점이면 키보드 + 12(cardFocus).
  const cardLayout = {
    cardFieldFocused,
    keyboardHeight: keyboardTarget,
    composerHeight: Math.max(0, bottomH - insets.bottom),
    tabBarHeight: insets.bottom,
    screenHeight,
  };
  const cf = cardFocus({ ...cardLayout, cardButtonBottom: 0 });
  const listContent = useMemo(
    () => ({ padding: 16, paddingBottom: 16 + headerH, paddingTop: cf.listBottomInset - listCut }),
    [headerH, cf.listBottomInset, listCut],
  );
  const [error, setError] = useState<string | null>(null);

  // D-11: AI 데이터 공유 동의 전에는 보내지 않고 동의 화면을 연다. 동의하면 미뤄 둔 말을 이어서 보낸다.
  const { consent } = useConsent();
  const [held, setHeld] = useState<{ text: string; withAttachment: boolean } | null>(null);
  useEffect(() => {
    if (held === null || needsConsent(consent)) return;
    setHeld(null);
    void pushLive(held.text, held.withAttachment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consent, held]);

  const pushLive = (text: string, withAttachment = true): Promise<boolean> => {
    if (!qa && needsConsent(consent)) {
      setHeld({ text, withAttachment });
      router.push('/consent');
      return Promise.resolve(false);
    }
    setError(null);
    // 보내는 즉시 말풍선을 올린다. 서버 행이 오면 같은 키로 그 행이 되어 다시 등장하지 않는다.
    const p = newPending(serverRef.current, pendingsRef.current, text, ++pendingSeq.current);
    setPendings((prev) => [...prev, p]);
    const send = live
      ? live.sendMessage(text, withAttachment && pending ? [pending] : [])
      : qa!.send(text);
    return send.then(
      () => {
        if (withAttachment) setPending(null);
        return true;
      },
      (e) => {
        setPendings((prev) => dropPending(prev, p.id));
        setError(
          e instanceof SecretBlockedError ? SECRET_REPLY : '보내지 못했어요. 다시 시도해 주세요.',
        );
        return false;
      },
    );
  };

  const attach = async () => {
    // QA 빌드 전용: 시스템 파일 선택창은 자동화하기 어려워 launch arg의 이름·내용을 첨부로 쓴다.
    const qaName = process.env.EXPO_PUBLIC_QA === '1' ? Settings.get('qaAttachName') : null;
    if (typeof qaName === 'string' && qaName) {
      const qaText = String(Settings.get('qaAttachText') ?? '');
      setPending({ name: qaName, bytes: new TextEncoder().encode(qaText), mimeType: 'text/plain' });
      return;
    }
    const r = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const f = r.canceled ? null : r.assets[0];
    if (!f) return;
    const bytes = new Uint8Array(await (await fetch(f.uri)).arrayBuffer());
    setPending({ name: f.name, bytes, mimeType: f.mimeType });
  };

  // 입력 중·열린 알림 제안의 만료 시각에 맞춘 타이머로 지나면 다시 그린다.
  // D-545 QA 고정 장면이면 그 장면의 시계, 아니면 지금 시각.
  const stepsNow = qa?.stepsNowMs ?? null;
  const nowMs = stepsNow ?? Date.now();
  const offerExpiry = snap ? nextOfferExpiry(snap, nowMs) : null;
  useExpiryTick(snap?.typingUntil);
  useExpiryTick(offerExpiry);
  // D-250: 실계정 대화가 비어 있으면 Labre의 첫 말이 올 때까지 최대 8초 같은 입력 중 점을 보인다(목 모드·QA는 제외).
  const welcomeWait = useWelcomeWait(welcomeWaitOn(live !== null, qa !== null, demoState), snap);
  const typing = (snap ? isTyping(snap, nowMs) : false) || welcomeWait;

  // 목록 항목: 서버 타임라인 + 보낸 직후 말풍선 + 입력 중. 키와 객체는 바뀐 부분만 바뀐다(chatMotion).
  const [pendings, setPendings] = useState<Pending[]>([]);
  const pendingSeq = useRef(0);
  const pendingsRef = useRef(pendings);
  pendingsRef.current = pendings;
  // P41(D-318) 대화 안 학교 계정 연결 카드. 연결 여부는 금고 목록(키·Face ID 없음)에서 읽고,
  // 저장은 금고 화면과 같은 함수(ensureMasterKey, addLogin)만 부른다. 값은 카드의 ref에서 훅까지만 간다.
  const bound = useVault();
  const vaultService = bound?.service ?? null;
  const [vaultItems, setVaultItems] = useState<VaultItemRecord[] | null>(null);
  // fix_password 카드 머리의 아이디 힌트(이 기기 메모에서만 읽는다. 키·Face ID 없음)
  const [idHints, setIdHints] = useState<Record<string, string>>({});
  const reloadVault = useCallback(() => {
    if (!vaultService) {
      setVaultItems(null);
      setIdHints({});
      return;
    }
    vaultService.listItems().then(setVaultItems, () => undefined);
    vaultService.getIdHints().then(setIdHints, () => undefined);
  }, [vaultService]);
  const consentRef = useRef(consent);
  consentRef.current = consent;
  const loginResult = useMemo(
    () =>
      createLoginResultSender({
        needsConsent: () => !qa && needsConsent(consentRef.current),
        openConsent: () => routerRef.current.push('/consent'),
        send: (cardId, result, site) =>
          data.sendLoginResult(cardId, result, site).then(() => {
            if (qaAccounts && qaAccountRows)
              qaRef.current?.append(qaAccountRows.qaResultRow(cardId, result, site, Date.now()));
          }),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  );
  useEffect(() => {
    void loginResult.release();
  }, [consent, loginResult]);
  // D-621 저장은 D-609의 useAccountConnect 하나로 모든 사이트를 다룬다. 비밀번호만 고치는 카드(fix_password)는 passwordFix.
  const { view: loginView, ctl: loginCtl } = useAccountConnect({
    getVault: () => vaultService,
    sendResult: loginResult.send,
    onSaved: reloadVault,
    openVault: () => routerRef.current.push(SETTINGS_HREF.vault as never),
  });
  const { view: fixView, ctl: fixCtl } = usePasswordFix({
    getVault: () => vaultService,
    sendResult: loginResult.send,
    onSaved: reloadVault,
  });
  // 저장 중·오류를 보일 카드(누른 카드 하나)
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  // 처음 열 때와 금고 화면에서 돌아와 다시 보일 때: 목록을 다시 읽고 복구 필요 표시를 지운다
  useEffect(() => {
    if (!isFocused) return;
    reloadVault();
    loginCtl.reset();
    fixCtl.reset();
  }, [isFocused, reloadVault, loginCtl, fixCtl]);
  const schoolAccount = bound && vaultItems ? schoolAccountOf(vaultItems) : null;
  const connectedSites = useMemo(
    () => (bound && vaultItems ? connectedSitesOf(vaultItems) : undefined),
    [bound, vaultItems],
  );
  // 입력창 + 메뉴의 사이트 고르기 시트가 '연결됨'을 보이는 목록 사이트 키(D-623, connectedSites와 같은 값)
  const connectedSiteKeys = useMemo(
    () => connectedSiteKeysOf(connectedSites, schoolAccount === 'connected'),
    [connectedSites, schoolAccount],
  );
  const serverItems = useMemo(
    () => (snap ? buildLive({ ...snap, schoolAccount, connectedSites }, nowMs) : []),
    // offerExpiry는 열린 알림 제안이 만료 시각을 넘을 때 바뀌어 buildLive를 다시 계산하게 한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snap, schoolAccount, connectedSites, offerExpiry],
  );
  const serverRef = useRef(serverItems);
  serverRef.current = serverItems;
  const motion = useRef({
    aliases: {} as Record<string, string>,
    ids: [] as string[],
    items: [] as LiveItem[],
  });
  const liveItems = useMemo(() => {
    const m = motion.current;
    const merged = applyPending(serverItems, pendings);
    const withTyping: LiveItem[] = typing
      ? [...merged, { id: typingId(m.aliases), kind: 'typing' }]
      : merged;
    m.aliases = adoptTypingSlot(m.aliases, m.ids, withTyping);
    const out = reuseItems(m.items, applyAliases(withTyping, m.aliases));
    m.items = out;
    m.ids = out.map(keyOf);
    return out;
  }, [serverItems, pendings, typing]);
  // 가장 최근 대기 승인 하나는 목록에서 빼서 입력창 바로 위에 세운다(v3). 대기 중에는 탭 바를 내린다.
  const dock = useMemo(
    () => (liveView ? dockApproval(liveItems) : { list: liveItems, docked: null }),
    [liveView, liveItems],
  );
  const docked = dock.docked;
  useHideTabBar(
    tabBarHidden({ focused: isFocused, approvalPending: docked !== null }) || cf.hideTabBar,
  );
  const rows: RowItem[] = liveView ? dock.list : items;
  const freshRef = useRef<FreshState>({ known: new Set(), fresh: new Map() });
  useMemo(() => {
    freshRef.current = nextFresh(
      freshRef.current,
      rows.map(keyOf),
      Date.now(),
      liveView ? snap !== null : true,
    );
  }, [rows, liveView, snap]);
  const listData = useMemo(() => [...rows].reverse(), [rows]);
  // '라브레가 한 일' 머리 줄을 누르면 그 줄은 제자리에 두고 줄 목록만 아래로 펼쳐지게 한다: 누른 행 바로 위 행을 기준으로
  // 목록이 위치를 붙든다(누른 직후 펼침·접힘이 끝날 때까지만. 그 밖에는 켜지 않아 새 말 따라가기와 겹치지 않는다).
  const stepsOpen = useStepsOpen();
  // D-565 QA 빌드 전용: -qaStepsOpen 1 이면 그 일의 줄을 처음부터 펼친 채로 둔다(학생이 누른 값과 같은 자리라 이후 누르기가 이긴다).
  const qaOpenSeeded = useRef(new Set<string>());
  const qaStepsOpen = process.env.EXPO_PUBLIC_QA === '1' && qa ? qa.stepsOpen : false;
  useEffect(() => {
    if (!qaStepsOpen) return;
    for (const r of snap?.workSteps ?? []) {
      if (qaOpenSeeded.current.has(r.work_ref)) continue;
      qaOpenSeeded.current.add(r.work_ref);
      stepsOpen.set(r.work_ref, true);
    }
  }, [qaStepsOpen, snap, stepsOpen]);
  const listDataRef = useRef(listData);
  listDataRef.current = listData;
  const [holdAt, setHoldAt] = useState<number | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdSteps = useCallback((workRef: string) => {
    const at = listDataRef.current.findIndex((i) => i.id === `steps:${workRef}`);
    if (at < 0) return;
    setHoldAt(at + 1);
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHoldAt(null), toggleSettleMs());
  }, []);
  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );
  const statusIds = useMemo(
    () => statusLineIds(rows as { id: string; kind: string; card?: string }[]),
    [rows],
  );

  // 푸시 탭(/?task=<id>): 그 작업의 승인 카드로 스크롤하고 2초 강조한다. 카드가 늦게 오면 도착할 때 한 번.
  const { task } = useLocalSearchParams<{ task?: string }>();
  const listRef = useRef<FlatList<RowItem>>(null);
  const qaScrollUp = process.env.EXPO_PUBLIC_QA === '1' ? (qa?.scrollUp ?? 0) : 0;
  const [highlight, setHighlight] = useState<string | null>(null);
  // QA 빌드 전용: -qaScrollUp <pt> 면 연 뒤 목록을 그만큼 위로 올려 둔다(스크롤된 상태 정지 캡처용). 일반 번들에서는 상수 분기로 빠진다.
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_QA !== '1') return;
    const up = Number(Settings.get('qaScrollUp') ?? 0) || qaScrollUp;
    if (!up) return;
    const t = setTimeout(
      () => listRef.current?.scrollToOffset({ offset: up, animated: false }),
      1500,
    );
    return () => clearTimeout(t);
  }, []);
  // 카드 칸 초점으로 여백이 바뀐 뒤 단추가 아직 키보드 아래면 그만큼 올린다(뒤집힌 목록이라 offset을 줄인다).
  useEffect(() => {
    if (!cf.hideComposer) return;
    let alive = true;
    const t = setTimeout(() => {
      const measure = cardButtonMeasure.current;
      if (!measure) return;
      void measure().then((y) => {
        if (!alive) return;
        const up = cardFocus({ ...cardLayout, cardButtonBottom: y }).scrollToOffset;
        if (up !== null)
          listRef.current?.scrollToOffset({
            offset: Math.max(0, offset.current - up),
            animated: !reduceRef.current,
          });
      });
    }, 80);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 숨김 여부·키보드 높이가 바뀔 때만
  }, [cf.hideComposer, keyboardTarget]);
  const dockListRef = useRef(dock.list);
  dockListRef.current = dock.list;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;
  const scrollToRow = useCallback((id: string) => {
    // 입력창 위에 떠 있는 승인 카드면 스크롤 없이 강조만 한다.
    const list = dockListRef.current;
    const at = list.findIndex((i) => i.id === id);
    if (at >= 0)
      listRef.current?.scrollToIndex({
        index: list.length - 1 - at,
        viewPosition: 0.5,
        animated: !reduceRef.current,
      });
  }, []);
  const target = live && typeof task === 'string' ? focusTarget(liveItems, task) : null;
  useEffect(() => {
    if (!target) return;
    scrollToRow(target);
    setHighlight(target);
    router.setParams({ task: undefined });
    const t = setTimeout(() => setHighlight(null), 2000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // 목록은 뒤집혀 있어 offset 0이 맨 아래다. 보낸 직후는 항상, 새 항목이 들어올 때는 맨 아래 근처에 있을 때만 내린다.
  // 새 행의 등장·이동 애니메이션이 맨 아래 따라가기를 겸하므로, 맨 아래에 있으면 따로 스크롤하지 않는다(두 번 움직이지 않음).
  const nearBottom = useRef(true);
  const offset = useRef(0);
  const stickNext = useRef(false);
  const newestId = rows.at(-1)?.id;
  useEffect(() => {
    const plan = scrollPlan({
      stick: stickNext.current,
      nearBottom: nearBottom.current,
      offset: offset.current,
      reduce,
    });
    stickNext.current = false;
    if (plan.scroll) listRef.current?.scrollToOffset({ offset: 0, animated: plan.animated });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newestId]);

  // D-624 + 메뉴에서 고른 사이트·주소로 계정 카드 행을 올린다. 행은 realtime으로 돌아와 카드로 그려진다.
  // 같은 사이트의 열린 카드가 있으면 새로 안 쓰고 그 카드로 스크롤한다. 거절·실패는 코드로 고른 한 줄 안내.
  const calling = useRef(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    [],
  );
  const callAccount = async (target: AccountCardTarget) => {
    if (calling.current) return;
    if (!qa && needsConsent(consentRef.current)) {
      routerRef.current.push('/consent');
      return;
    }
    calling.current = true;
    stickNext.current = true;
    const r = await callAccountCard(target, {
      items: serverRef.current,
      connected: [...connectedSiteKeys, ...(connectedSites ?? [])],
      post: (card, body) =>
        data.postAccountLoginCard(card, body).then(() => {
          if (qaAccounts && qaAccountRows)
            qa?.append(qaAccountRows.qaCardRow(card, body, qa.stepsNowMs ?? Date.now()));
        }),
    }).finally(() => {
      calling.current = false;
    });
    if (r.ok) {
      if (!r.reused) return;
      stickNext.current = false;
      const row = serverRef.current.find((i) => i.kind === 'school_login' && i.cardId === r.cardId);
      if (row) {
        scrollToRow(row.id);
        setHighlight(row.id);
        setTimeout(() => setHighlight((h) => (h === row.id ? null : h)), 2000);
      }
      return;
    }
    stickNext.current = false;
    const notice = accountCallMessage(r.code);
    setError(notice);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setError((e) => (e === notice ? null : e)), 4000);
  };

  const push = (text: string, withAttachment = true): Promise<boolean> => {
    stickNext.current = true;
    if (live || qa) return pushLive(text, withAttachment);
    setItems((prev) => [...prev, { id: `u${prev.length}`, kind: 'me', text }]);
    answer(text, data, data).then((reply) =>
      setItems((prev) => [...prev, { id: `a${prev.length}`, kind: 'labre', text: reply }]),
    );
    return Promise.resolve(true);
  };

  // 응답한 카드는 대화 문장으로 바꿔 다시 누를 수 없게 한다.
  const settle = (card: CardKind, text: string) =>
    setItems((prev) =>
      prev.map((i) => (i.kind === 'card' && i.card === card ? { ...i, kind: 'labre', text } : i)),
    );

  const taskCards: CardRenderers = {
    task: () => (
      <TaskCard
        {...MOCK_TASK}
        actions={!items.some((i) => i.kind === 'card' && i.card === 'approval')}
        onOpenLive={() => router.push('/live')}
        onStop={() => settle('task', '교내장학 신청을 멈췄어요.')}
      />
    ),
    // 목 모드(Supabase 없음)는 목 대화 흐름을 그대로 두고 카드만 v3 모양이다. 승인 뒤 대화에 머문다(실제 대화와 같음).
    approval: () => (
      <ApprovalCard
        {...MOCK_APPROVAL}
        onApprove={() => settle('approval', approvalReply(true))}
        onDeny={() => settle('approval', approvalReply(false))}
      />
    ),
    handoff: () => <HandoffCard {...MOCK_HANDOFF} onOpenLive={() => router.push('/live')} />,
    result: () => <ResultCard {...MOCK_RESULT} />,
  };

  // QA 움직임 장면: 일정 시각에 말을 보낸다(실제 보내기와 같은 경로).
  const pushRef = useRef(push);
  pushRef.current = push;
  useEffect(() => {
    const text = qa?.autoSend;
    if (!text) return;
    const t = setTimeout(() => pushRef.current(text), qa.autoSendAt);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const render = (item: ChatItem) => {
    switch (item.kind) {
      case 'date':
        return <DateDivider label={item.label} />;
      case 'chip':
        return <SystemChip label={item.label} />;
      case 'card':
        return (cards[item.card] ?? taskCards[item.card])?.() ?? null;
      default:
        return (
          <Bubble
            from={item.kind}
            text={item.text}
            time={item.time}
            status={statusIds.has(item.id)}
          />
        );
    }
  };

  const renderMockRef = useRef(render);
  renderMockRef.current = render;
  // 승인 응답: 승인은 1회(카드의 approvalScope), 거절은 scope 없음. 승인 뒤에도 대화에 머문다.
  const respond = useCallback(
    (approvalId: string, decision: 'approved' | 'denied', scope?: ApprovalScope) => {
      if (live) void live.respondApproval(approvalId, decision, scope);
      else qaRef.current?.respond(approvalId);
    },
    [live],
  );
  const dockedTask = docked ? (docked.taskId ?? '') : null;
  const schoolLogin = useMemo<SchoolLoginActions>(() => {
    const openAccounts = () => routerRef.current.push(SETTINGS_HREF.vault as never);
    const targetOf = (t: SchoolLoginTarget): ConnectTarget | null =>
      t.site !== 'custom'
        ? { kind: 'site', site: t.site }
        : t.origin
          ? { kind: 'custom', origin: t.origin }
          : null;
    const focusActions: Pick<SchoolLoginActions, 'onFieldFocusChange' | 'onButtonLayout'> = {
      onFieldFocusChange: setCardFieldFocused,
      onButtonLayout: (m) => {
        cardButtonMeasure.current = m;
      },
    };
    const later = (t: SchoolLoginTarget) => {
      const target = targetOf(t);
      if (target) void loginCtl.later(t.cardId, target);
    };
    // QA 고정 장면: 금고가 없어도 카드 단추가 눌린 모양으로 그려지게 처리기만 둔다(아무 일도 하지 않는다).
    // D-626 -qaChatAccounts 1 이면 QA 빌드의 메모리 금고로 실제 저장 흐름을 돈다(아래 처리기).
    if (qa && !qaAccounts)
      return {
        onConnect: () => undefined,
        onLater: () => undefined,
        onOpenAccounts: openAccounts,
        // 고치는 카드는 연결된 아이디 힌트를 머리에 보인다(가짜 값)
        hintFor: (t) => (t.variant === 'fix_password' ? 'ja••••24' : undefined),
        ...focusActions,
      };
    if (!bound) {
      // 금고가 안 묶였으면(로그인 전) 연결하기를 막고 이유만 보인다
      return {
        onLater: later,
        error: '로그인한 뒤 연결할 수 있어요',
        onOpenAccounts: openAccounts,
        ...focusActions,
      };
    }
    return {
      ...focusActions,
      onConnect: (t, take) => {
        setBusyCardId(t.cardId);
        loginCtl.reset();
        fixCtl.reset();
        if (t.variant === 'fix_password') {
          const itemId = itemForCard(vaultItems ?? [], t.site, t.origin)?.id ?? null;
          void fixCtl.change({ cardId: t.cardId, site: t.site, itemId }, () => take().password);
          return;
        }
        const target = targetOf(t);
        if (target) void loginCtl.connect(target, take, { cardId: t.cardId });
      },
      onLater: later,
      busyCardId,
      error: loginView.error ?? fixView.error,
      saving: loginView.saving || fixView.saving,
      onOpenVault:
        loginView.needsRestore || fixView.needsRestore ? () => loginCtl.openVault() : undefined,
      onOpenAccounts: openAccounts,
      hintFor: (t) => {
        const item = itemForCard(vaultItems ?? [], t.site, t.origin);
        return item ? idHints[item.id] : undefined;
      },
    };
  }, [
    qa,
    qaAccounts,
    bound,
    loginCtl,
    fixCtl,
    loginView,
    fixView,
    busyCardId,
    vaultItems,
    idHints,
  ]);
  const actions = useMemo<RowActions>(
    () => ({
      live,
      openLive: (taskId) => routerRef.current.push(liveHref(taskId) as never),
      respond,
      cancelTask: (taskId) => void live?.cancelTask(taskId),
      send: (text) => pushRef.current(text, false),
      docked: dockedTask === null ? null : { taskId: dockedTask || null },
      schoolLogin,
      stepsOpen,
      holdSteps,
    }),
    [live, respond, dockedTask, schoolLogin, stepsOpen, holdSteps],
  );
  // 오른쪽 위 캡슐(D-548): 한 일 묶음 막힘('확인 필요')이 우선, 없으면 돌고 있는 작업(D-295)이나 진행 중 한 일('작업 중').
  const runningTask = snap ? activeTaskId(snap) : null;
  const capsule = useMemo(
    () => combineCapsule(stepsCapsule(liveItems), runningTask),
    [liveItems, runningTask],
  );
  // renderItem·keyExtractor는 고정이고 행은 memo라서, 메시지 하나가 와도 바뀐 행만 다시 그려진다.
  const renderItem = useCallback(
    ({ item }: { item: RowItem }) => {
      const fresh = isFresh(freshRef.current, item.id, Date.now());
      return liveView ? (
        <LiveRow
          item={item as LiveItem}
          highlighted={item.id === highlight}
          fresh={fresh}
          status={statusIds.has(item.id)}
          actions={actions}
        />
      ) : (
        <MotionRow kind={item.kind} fresh={fresh}>
          {renderMockRef.current(item as ChatItem)}
        </MotionRow>
      );
    },
    [liveView, highlight, actions, statusIds],
  );

  return (
    // 키보드가 올라와도 입력창이 가려지지 않게 한다. 움직임의 출처는 키보드 프레임 값 하나다.
    <Screen top={false} bottom={false}>
      <ReduceMotionContext.Provider value={reduce}>
        <StepsNowProvider value={stepsNow}>
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1, overflow: 'hidden' }}>
              <Animated.View style={[{ flex: 1 }, shellStyle]}>
                {/* 목록은 탭 바 뒤로 이어진다. 뒤집힌 목록에 iOS 26 가장자리 효과가 걸리면 목록 전체가 흐려져서 끈다(ScrollEdgeOff, D-159). */}
                <EdgeWrap style={[StyleSheet.absoluteFill, { bottom: listCut }]}>
                  <Animated.FlatList
                    ref={listRef}
                    onScrollToIndexFailed={(e) =>
                      listRef.current?.scrollToOffset({ offset: e.averageItemLength * e.index })
                    }
                    accessibilityLabel="Labre와의 대화"
                    onScroll={(e) => {
                      offset.current = e.nativeEvent.contentOffset.y;
                      nearBottom.current = offset.current < 120;
                    }}
                    scrollEventThrottle={100}
                    keyboardShouldPersistTaps="handled"
                    inverted
                    data={listData}
                    extraData={highlight}
                    keyExtractor={keyOf}
                    renderItem={renderItem}
                    itemLayoutAnimation={reduce ? undefined : LIST_LAYOUT}
                    skipEnteringExitingAnimations
                    maintainVisibleContentPosition={
                      holdAt === null ? undefined : { minIndexForVisible: holdAt }
                    }
                    ItemSeparatorComponent={Separator}
                    // 뒤집힌 목록의 머리 = 화면 아래쪽 끝. 오류·쉬는 중 줄은 마지막 말 아래에서 함께 스크롤된다(입력창 뒤 대화 위에 글자가 겹치지 않게).
                    ListHeaderComponent={
                      error || resting ? (
                        <View style={{ paddingTop: 8, gap: 6 }}>
                          {error ? <SystemChip label={error} /> : null}
                          {resting ? (
                            <Text
                              variant="footnote"
                              style={{ color: colors.fg2, paddingHorizontal: 4 }}
                              accessibilityRole="text"
                            >
                              {REST_LINE}
                            </Text>
                          ) : null}
                        </View>
                      ) : undefined
                    }
                    contentContainerStyle={listContent}
                    style={StyleSheet.absoluteFill}
                  />
                </EdgeWrap>
                {/* 아래쪽(D-159, 피클 레퍼런스): 띠 없이 대화가 입력창·탭 바 유리 뒤로 화면 끝까지 이어지고 맨 아래만 옅게 흐려진다. */}
                <BottomEdge overlayHeight={bottomH} />
                <QaLastLink />
                <View
                  pointerEvents={cf.hideComposer ? 'none' : 'box-none'}
                  accessibilityElementsHidden={cf.hideComposer}
                  importantForAccessibility={cf.hideComposer ? 'no-hide-descendants' : 'auto'}
                  onLayout={(e) => setBottomH(Math.ceil(e.nativeEvent.layout.height))}
                  // 카드 칸 초점이면 입력창을 숨긴다(자리는 두어 쓰던 글이 남는다). 이동이 없어 키보드 뒤에 있다.
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    opacity: cf.hideComposer ? 0 : 1,
                  }}
                >
                  {docked ? (
                    // 입력창 바로 위. 트리에서 입력창보다 앞이라 VoiceOver가 먼저 읽는다.
                    <View style={{ paddingHorizontal: 12, paddingTop: 4 }}>
                      <View
                        style={{
                          borderRadius: 30,
                          borderWidth: 2,
                          borderColor: highlight === docked.id ? colors.accent : 'transparent',
                        }}
                      >
                        <ApprovalCard
                          key={docked.id}
                          what={docked.what}
                          where={docked.where}
                          values={docked.values}
                          reason={docked.reason}
                          aiUse={docked.aiUse}
                          onApprove={(scope) => respond(docked.approvalId, 'approved', scope)}
                          onDeny={() => respond(docked.approvalId, 'denied')}
                        />
                      </View>
                    </View>
                  ) : null}
                  <Composer
                    onSend={push}
                    // 첨부는 실제 대화(Supabase)에서만 동작한다. 목 모드에서는 +를 숨기지 않고 비활성으로 둔다(Composer).
                    onAttach={live || qa ? () => void attach() : undefined}
                    attachment={pending?.name}
                    // 계정 연결은 금고가 묶인 실제 대화에서만(D-623). 고른 값으로 카드 행을 올린다(D-624).
                    canCallAccount={(live !== null || qaAccounts) && bound !== null}
                    connectedSiteKeys={connectedSiteKeys}
                    onCallAccountCard={(t) => void callAccount(t)}
                  />
                </View>
              </Animated.View>
            </View>
            {/* 위쪽(D-237, 피클 레퍼런스): 목록은 상태 표시줄·칩 뒤까지 지나가고 위로 갈수록 점진 블러로 흐릿하게 비친다(투명도 줄이기면 불투명 띠).
              헤더 높이(headerH)는 상태 표시줄을 포함해 재므로 목록 여백(16 + headerH)이 그대로 맞는다. 칩은 가운데 유리, 누르면 설정 탭. */}
            <TopEdge height={headerH} />
            <View
              pointerEvents="box-none"
              onLayout={(e) => setHeaderH(Math.ceil(e.nativeEvent.layout.height))}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                paddingTop: insets.top + TITLE_BAR.padTop,
                paddingBottom: TITLE_BAR.padBottom,
              }}
            >
              {/* 한 줄 헤더(D-236): 칩 안에 로고·Labre·작은 회색 부제를 나란히. 좁으면 부제 뒤쪽(요약)부터 말줄임 */}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={SIDE_LEFT} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={chip.label}
                  accessibilityValue={chip.detail ? { text: chip.detail } : undefined}
                  onPress={() => routerRef.current.navigate(chip.href)}
                  hitSlop={{
                    top: TITLE_BAR.hitSlopV,
                    bottom: TITLE_BAR.hitSlopV,
                    left: 6,
                    right: 6,
                  }}
                  style={{
                    flexShrink: 1,
                    maxWidth: titleChipMaxWidth(
                      width,
                      capsule.kind !== 'none',
                      capsule.kind === 'check',
                    ),
                  }}
                >
                  <GlassChip
                    interactive
                    style={{
                      minHeight: TITLE_BAR.chipH,
                      borderRadius: TITLE_BAR.chipH / 2,
                      paddingHorizontal: 12,
                      alignSelf: 'stretch',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        alignSelf: 'stretch',
                        gap: 6,
                      }}
                    >
                      <Logo size={TITLE_BAR.logo} />
                      <Text
                        variant="sectionLabel"
                        style={{ fontWeight: '700' }}
                        numberOfLines={1}
                        accessibilityElementsHidden
                      >
                        Labre
                      </Text>
                      <Text
                        variant="footnote"
                        numberOfLines={1}
                        style={{ color: colors.fg2, flexShrink: 1 }}
                        accessibilityElementsHidden
                      >
                        {chip.subtitle}
                      </Text>
                    </View>
                  </GlassChip>
                </Pressable>
                <View style={SIDE_RIGHT}>
                  {capsule.kind !== 'none' ? (
                    <TopCapsule
                      capsule={capsule}
                      reduce={reduce}
                      onOpenLive={(taskId) => routerRef.current.push(liveHref(taskId) as never)}
                      onScrollTo={scrollToRow}
                    />
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </StepsNowProvider>
      </ReduceMotionContext.Provider>
      {/* 처음 금고를 만든 저장 뒤 한 번만: 복구 코드는 카드가 아니라 화면 아래 시트가 보인다(시안 E4) */}
      {loginView.recovery ? (
        <RecoveryCodeSheet
          visible
          code={loginView.recovery.code}
          onAck={() => void loginCtl.ackRecovery()}
          onLater={() => void loginCtl.keepNoRecovery()}
        />
      ) : null}
    </Screen>
  );
}
