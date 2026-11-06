import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Settings, View } from 'react-native';
import { GlassButton } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { SECRET_REPLY } from '../../../../../services/worker/src/interaction/secret';
import { SecretBlockedError, SupabaseProvider, useData } from '../../data';
import type { ChatFile } from '../../data/supabase/chatTypes';
import { buildLive, toApprovalScope, type LiveItem } from './liveModel';
import { useLiveChat } from './useLiveChat';
import { answer } from './answer';
import { ApprovalCard } from './cards/ApprovalCard';
import { BriefingCard } from './cards/BriefingCard';
import { ChangeCard } from './cards/ChangeCard';
import { CheckCard } from './cards/CheckCard';
import { DeadlineCard } from './cards/DeadlineCard';
import { EasyAuthCard } from './cards/EasyAuthCard';
import { HandoffCard } from './cards/HandoffCard';
import { OtpCard } from './cards/OtpCard';
import { ResultCard } from './cards/ResultCard';
import { TaskCard } from './cards/TaskCard';
import { approvalReply, type TaskStep } from './cards/taskCardModel';
import { Bubble, DateDivider, SystemChip } from './Bubble';
import { Composer } from './Composer';
import { liveHref } from '../live/liveAccess';
import { QuickChips } from './QuickChips';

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
  const [items, setItems] = useState(INITIAL);

  const data = useData();
  const live = data instanceof SupabaseProvider ? data : null;
  const snap = useLiveChat(data);
  const [pending, setPending] = useState<ChatFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pushLive = (text: string) => {
    setError(null);
    live!.sendMessage(text, pending ? [pending] : []).then(
      () => setPending(null),
      (e) =>
        setError(
          e instanceof SecretBlockedError ? SECRET_REPLY : '보내지 못했어요. 다시 시도해 주세요.',
        ),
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

  const renderLive = (item: LiveItem) => {
    switch (item.kind) {
      case 'me':
      case 'labre':
        return <Bubble from={item.kind} text={item.text} />;
      case 'task':
        return (
          <TaskCard
            title={item.title}
            steps={item.steps}
            onStop={() => void live!.cancelTask(item.taskId)}
          />
        );
      case 'approval':
        return (
          <ApprovalCard
            what={item.what}
            where={item.where}
            value=""
            aiUse={item.aiUse}
            // 승인 뒤에도 대화에 머문다: 진행 단계와 결과 카드가 이어서 올라온다.
            onApprove={(scope) =>
              void live!.respondApproval(item.approvalId, 'approved', toApprovalScope(scope))
            }
            onDeny={() => void live!.respondApproval(item.approvalId, 'denied')}
          />
        );
      case 'handoff':
        return (
          <HandoffCard
            reason={item.reason}
            remainingSec={0}
            onOpenLive={() => router.push(liveHref(item.taskId) as never)}
          />
        );
      case 'otp':
        return (
          <OtpCard
            reason={item.reason}
            onSubmit={(code) => live!.submitOtp(item.approvalId, code)}
            onOpenLive={() => router.push(liveHref(item.taskId) as never)}
          />
        );
      case 'easy_auth':
        return (
          <EasyAuthCard
            reason={item.reason}
            onContinue={() => void live!.respondApproval(item.approvalId, 'approved')}
            onOpenLive={() => router.push(liveHref(item.taskId) as never)}
          />
        );
      case 'result':
        return <ResultCard title={item.title} />;
    }
  };

  const liveItems = snap ? buildLive(snap) : [];

  const push = (text: string) => {
    if (live) return pushLive(text);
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

  return (
    // 키보드가 올라와도 입력창이 가려지지 않게 한다.
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingTop: 56,
          paddingBottom: 8,
        }}
      >
        <GlassButton label="달력" onPress={() => router.push('/week')}>
          <Text>▦</Text>
        </GlassButton>
        <View style={{ alignItems: 'center' }}>
          <Text size={17} style={{ fontWeight: '700' }} accessibilityRole="header">
            Labre
          </Text>
          <Text size={12} style={{ color: colors.fg2 }}>
            이번 주 마감 3건 · 내일 1건
          </Text>
        </View>
        <GlassButton label="설정" onPress={() => router.push('/settings')}>
          <Text>⚙</Text>
        </GlassButton>
      </View>
      <FlatList
        accessibilityLabel="Labre와의 대화"
        inverted
        data={(live ? [...liveItems].reverse() : [...items].reverse()) as (ChatItem | LiveItem)[]}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (live ? renderLive(item as LiveItem) : render(item as ChatItem))}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        contentContainerStyle={{ padding: 16 }}
        style={{ flex: 1 }}
      />
      <QuickChips onPick={push} />
      {error ? <SystemChip label={error} /> : null}
      <Composer
        onSend={push}
        onRecord={() => router.push('/record')}
        onAttach={live ? () => void attach() : undefined}
        attachment={pending?.name}
      />
    </KeyboardAvoidingView>
  );
}
