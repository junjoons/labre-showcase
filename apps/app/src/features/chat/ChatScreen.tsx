import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { type FlatList, Settings, View } from 'react-native';
import { GlassButton } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { SECRET_REPLY } from '../../../../../services/worker/src/interaction/secret';
import { SecretBlockedError, SupabaseProvider, useData } from '../../data';
import type { ChatFile } from '../../data/supabase/chatTypes';
import { buildLive, focusTarget, isTyping, type LiveItem } from './liveModel';
import { useExpiryTick, useLiveChat } from './useLiveChat';
import { answer } from './answer';
import { ApprovalCard } from './cards/ApprovalCard';
import { BriefingCard } from './cards/BriefingCard';
import { ChangeCard } from './cards/ChangeCard';
import { CheckCard } from './cards/CheckCard';
import { DeadlineCard } from './cards/DeadlineCard';
import { HandoffCard } from './cards/HandoffCard';
import { ResultCard } from './cards/ResultCard';
import { TaskCard } from './cards/TaskCard';
import { approvalReply, type TaskStep } from './cards/taskCardModel';
import { Bubble, DateDivider, SystemChip } from './Bubble';
import { Composer } from './Composer';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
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
  typingId,
  type FreshState,
  type Pending,
} from './chatMotion';
import { LiveRow, type RowActions } from './LiveRow';
import { LIST_LAYOUT, MotionRow, ReduceMotionContext } from './motion';
import { useReduceMotion } from '../recording/RecordingScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stickyTranslateY } from './composerLogic';
import { useKeyboardFrame } from './useKeyboardFrame';
import { liveHref } from '../live/liveAccess';
import { needsConsent } from '../onboarding/consent';
import { useConsent } from '../onboarding/ConsentContext';
import { QuickChips } from './QuickChips';
import { headerSubtitle, weekSummary } from '../week/remaining';
import { Icon } from '../../components/icons';
import { Logo } from '../../components/Logo';
import { Screen } from '../../components/Screen';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 픽스처를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

// QA 빌드에서만 고정 대화(와 움직임 장면)를 그린다. 상수 분기라 일반 번들에서는 require가 빠진다.
const useQaChat: (get: (key: string) => unknown) => import('./qaChatFixture').QaChat | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaChatFixture') as typeof import('./qaChatFixture')).useQaChat
    : () => null;

const keyOf = (i: { id: string }) => i.id;
const Separator = () => <View style={{ height: 8 }} />;
const LIST_CONTENT = { padding: 16 } as const;
const FILL = { flex: 1 } as const;
type RowItem = ChatItem | LiveItem;

export type CardKind =
  'briefing' | 'change' | 'check' | 'd1' | 'task' | 'approval' | 'handoff' | 'result';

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
  { id: 's1', kind: 'chip', label: '회로이론 수업 녹음 10:30–11:45 · 공지 1건' },
  {
    id: 'm4',
    kind: 'labre',
    text: '회로이론 수업에서 일정 변경을 1건 들었어요. 녹음은 공지만 확인하고 지웠어요.',
  },
  { id: 'c2', kind: 'card', card: 'change' },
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
const MOCK_TASK: { title: string; steps: TaskStep[] } = {
  title: '교내장학 신청',
  steps: [
    { label: '학과 공지 확인', state: 'done' },
    { label: '신청서 작성', state: 'done' },
    { label: '제출 전 승인', state: 'active' },
    { label: '제출', state: 'todo' },
  ],
};
const MOCK_APPROVAL = {
  what: '교내장학 신청서 제출',
  where: '학과 장학 신청 페이지',
  value: '융합전자공학부 1학년 · 성적우수',
};
const MOCK_HANDOFF = { reason: '보안 문자는 직접 입력해 주세요', remainingSec: 272 };
const MOCK_RESULT = {
  plain: true,
  title: '교내장학 신청을 접수했어요',
  receiptNo: 'S-0000',
  sourceUrl: 'https://dept.example.com/notice/2',
};

export const DEFAULT_CARDS: CardRenderers = {
  briefing: () => <BriefingCard />,
  change: () => <ChangeCard />,
  check: () => <CheckCard />,
  d1: () => <DeadlineCard />,
};

export function ChatScreen({ cards = DEFAULT_CARDS }: { cards?: CardRenderers }) {
  const { colors } = useTheme();
  const router = useRouter();
  const keyboard = useKeyboardFrame();
  const insets = useSafeAreaInsets();
  // 목록·칩·입력창 전체를 하나로 묶어 키보드와 같은 프레임으로 변환(translateY)만 한다. 키보드가 움직이는 동안 레이아웃은 바뀌지 않는다.
  // 위로 밀려 나간 부분은 헤더 아래 영역에서 잘려, 뒤집힌 목록의 마지막 메시지가 입력창 위에 붙은 채 올라간다.
  const shellStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: stickyTranslateY(keyboard.height.value, insets.bottom),
      },
    ],
  }));
  const [items, setItems] = useState(INITIAL);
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
  // QA 빌드 전용: launch arg로 고정 대화(Markdown 답변, 카드 뒤 새 메시지)와 움직임 장면을 그린다.
  const qa = useQaChat((k) => Settings.get(k));
  const snap = qa?.snap ?? liveSnap;
  const liveView = live !== null || qa !== null;
  const [pending, setPending] = useState<ChatFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  // D-11: AI 데이터 공유 동의 전에는 보내지 않고 동의 화면을 연다. 동의하면 미뤄 둔 말을 이어서 보낸다.
  const { consent } = useConsent();
  const [held, setHeld] = useState<string | null>(null);
  useEffect(() => {
    if (held === null || needsConsent(consent)) return;
    setHeld(null);
    pushLive(held);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consent, held]);

  const pushLive = (text: string) => {
    if (!qa && needsConsent(consent)) {
      setHeld(text);
      router.push('/consent');
      return;
    }
    setError(null);
    // 보내는 즉시 말풍선을 올린다. 서버 행이 오면 같은 키로 그 행이 되어 다시 등장하지 않는다.
    const p = newPending(serverRef.current, pendingsRef.current, text, ++pendingSeq.current);
    setPendings((prev) => [...prev, p]);
    const send = live ? live.sendMessage(text, pending ? [pending] : []) : qa!.send(text);
    send.then(
      () => setPending(null),
      (e) => {
        setPendings((prev) => dropPending(prev, p.id));
        setError(
          e instanceof SecretBlockedError ? SECRET_REPLY : '보내지 못했어요. 다시 시도해 주세요.',
        );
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

  // 입력 중은 타임라인 맨 아래. 만료 시각에 맞춘 타이머 하나로 숨긴다.
  useExpiryTick(snap?.typingUntil);
  const typing = snap ? isTyping(snap, Date.now()) : false;

  // 목록 항목: 서버 타임라인 + 보낸 직후 말풍선 + 입력 중. 키와 객체는 바뀐 부분만 바뀐다(chatMotion).
  const [pendings, setPendings] = useState<Pending[]>([]);
  const pendingSeq = useRef(0);
  const pendingsRef = useRef(pendings);
  pendingsRef.current = pendings;
  const serverItems = useMemo(() => (snap ? buildLive(snap) : []), [snap]);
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
  const rows: RowItem[] = liveView ? liveItems : items;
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

  // 푸시 탭(/?task=<id>): 그 작업의 승인 카드로 스크롤하고 2초 강조한다. 카드가 늦게 오면 도착할 때 한 번.
  const { task } = useLocalSearchParams<{ task?: string }>();
  const listRef = useRef<FlatList<RowItem>>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const target = live && typeof task === 'string' ? focusTarget(liveItems, task) : null;
  useEffect(() => {
    if (!target) return;
    const index = liveItems.length - 1 - liveItems.findIndex((i) => i.id === target);
    listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: true });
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

  const push = (text: string) => {
    stickNext.current = true;
    if (live || qa) return pushLive(text);
    setItems((prev) => [...prev, { id: `u${prev.length}`, kind: 'me', text }]);
    answer(text, data, data).then((reply) =>
      setItems((prev) => [...prev, { id: `a${prev.length}`, kind: 'labre', text: reply }]),
    );
  };

  // 응답한 카드는 대화 문장으로 바꿔 다시 누를 수 없게 한다.
  const settle = (card: CardKind, text: string) =>
    setItems((prev) =>
      prev.map((i) => (i.kind === 'card' && i.card === card ? { ...i, kind: 'labre', text } : i)),
    );

  const taskCards: CardRenderers = {
    task: () => (
      <TaskCard {...MOCK_TASK} onStop={() => settle('task', '교내장학 신청을 멈췄어요.')} />
    ),
    approval: () => (
      <ApprovalCard
        {...MOCK_APPROVAL}
        onApprove={(scope) => {
          settle('approval', approvalReply(scope));
          router.push('/live');
        }}
        onDeny={() => settle('approval', approvalReply(null))}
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
        return <Bubble from={item.kind} text={item.text} time={item.time} />;
    }
  };

  const renderMockRef = useRef(render);
  renderMockRef.current = render;
  const actions = useMemo<RowActions>(
    () => ({ live, openLive: (taskId) => routerRef.current.push(liveHref(taskId) as never) }),
    [live],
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
          actions={actions}
        />
      ) : (
        <MotionRow kind={item.kind} fresh={fresh}>
          {renderMockRef.current(item as ChatItem)}
        </MotionRow>
      );
    },
    [liveView, highlight, actions],
  );

  return (
    // 키보드가 올라와도 입력창이 가려지지 않게 한다. 움직임의 출처는 키보드 프레임 값 하나다.
    <Screen bottom={false}>
      <ReduceMotionContext.Provider value={reduce}>
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingTop: 2,
              paddingBottom: 8,
              backgroundColor: colors.bg,
            }}
          >
            <GlassButton label="달력" onPress={() => router.push('/week')}>
              <Icon name="calendar" size={20} color={colors.fg} />
            </GlassButton>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Logo size={22} />
                <Text variant="headline" style={{ fontWeight: '700' }} accessibilityRole="header">
                  Labre
                </Text>
              </View>
              {subtitle ? (
                <Text variant="footnote" style={{ color: colors.fg2 }}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <GlassButton label="설정" onPress={() => router.push('/settings')}>
              <Icon name="settings" size={20} color={colors.fg} />
            </GlassButton>
          </View>
          <View style={{ flex: 1, overflow: 'hidden' }}>
            <Animated.View style={[{ flex: 1 }, shellStyle]}>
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
                inverted
                data={listData}
                extraData={highlight}
                keyExtractor={keyOf}
                renderItem={renderItem}
                itemLayoutAnimation={reduce ? undefined : LIST_LAYOUT}
                skipEnteringExitingAnimations
                ItemSeparatorComponent={Separator}
                contentContainerStyle={LIST_CONTENT}
                style={FILL}
              />
              <QuickChips onPick={push} />
              {error ? <SystemChip label={error} /> : null}
              <Composer
                onSend={push}
                onRecord={() => router.push('/record')}
                onAttach={live ? () => void attach() : undefined}
                attachment={pending?.name}
                keyboard={keyboard}
              />
            </Animated.View>
          </View>
        </View>
      </ReduceMotionContext.Provider>
    </Screen>
  );
}
