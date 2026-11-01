import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { FlatList, View } from 'react-native';
import { GlassButton } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { useData } from '../../data';
import { answer } from './answer';
import { BriefingCard } from './cards/BriefingCard';
import { ChangeCard } from './cards/ChangeCard';
import { CheckCard } from './cards/CheckCard';
import { DeadlineCard } from './cards/DeadlineCard';
import { Bubble, DateDivider, SystemChip } from './Bubble';
import { Composer } from './Composer';
import { QuickChips } from './QuickChips';

export type CardKind = 'briefing' | 'change' | 'check' | 'd1';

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
];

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

  const push = (text: string) => {
    setItems((prev) => [...prev, { id: `u${prev.length}`, kind: 'me', text }]);
    answer(text, data, { now: () => new Date() }).then((reply) =>
      setItems((prev) => [...prev, { id: `a${prev.length}`, kind: 'labre', text: reply }]),
    );
  };

  const render = (item: ChatItem) => {
    switch (item.kind) {
      case 'date':
        return <DateDivider label={item.label} />;
      case 'chip':
        return <SystemChip label={item.label} />;
      case 'card':
        return cards[item.card]?.() ?? null;
      default:
        return <Bubble from={item.kind} text={item.text} time={item.time} />;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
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
        data={[...items].reverse()}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => render(item)}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        contentContainerStyle={{ padding: 16 }}
        style={{ flex: 1 }}
      />
      <QuickChips onPick={push} />
      <Composer onSend={push} onRecord={() => router.push('/record')} />
    </View>
  );
}
