import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, View } from 'react-native';
import { Card, SectionLabel, TOUCH_MIN } from '../../components/display';
import { useData } from '../../data';
import { MOCK_DONE_ID } from '../../data/mockLecture';
import type { DeadlineItem, Profile, WeekView } from '../../data';
import { Text, useTheme } from '../../theme';
import { profileView } from '../settings/sections/model';
import { dDay } from '../../../../../packages/shared/src/date/seoul';
import { ddayLabel } from '../week/ddayLabel';
import { answer } from '../chat/answer';
import { Bubble, DateDivider, SystemChip } from '../chat/Bubble';
import { LectureCard } from '../chat/cards/LectureCard';
import { CheckCard } from '../chat/cards/CheckCard';
import { INITIAL, type ChatItem } from '../chat/ChatScreen';
import { Composer } from '../chat/Composer';
import { initialRecording, formatTimer, tick, togglePause } from '../recording/recordingModel';
import {
  clockLabel,
  dayState,
  dayTitle,
  headline,
  weekRange,
  padFixedAnswer,
  toggleSelect,
  weekColumns,
} from './padModel';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const label = (ymd: string) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  return `${WD[d.getUTCDay()]} ${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};

// 패드 대화: 폰과 같은 메시지에 수업 중 칩과 안내를 붙인다.
const CHAT: ChatItem[] = [
  ...INITIAL.slice(
    0,
    INITIAL.findIndex((i) => i.id === 's1'),
  ),
  { id: 'p1', kind: 'chip', label: '회로이론 수업 녹음 중 · 10:30부터' },
  {
    id: 'p2',
    kind: 'labre',
    text: '수업 듣는 동안 조용히 있을게요. 마감이나 시험 이야기가 나오면 수업 끝나고 정리해 드릴게요.',
  },
];

function Sidebar({ profile }: { profile: Profile | null }) {
  const { colors } = useTheme();
  const router = useRouter();
  const menu: { name: string; badge?: number; active?: boolean; href?: string }[] = [
    { name: '대화', active: true },
    { name: '이번 주', badge: 3, href: '/week' },
    { name: '월요일 브리핑', href: '/briefing' },
    { name: '녹음 기록', href: '/record' },
    { name: '설정', href: '/settings' },
  ];
  return (
    <View style={{ width: 248, padding: 16, backgroundColor: colors.surface2 }}>
      <Text
        variant="title2"
        style={{ fontWeight: '800', marginBottom: 16 }}
        accessibilityRole="header"
      >
        Labre
      </Text>
      <View style={{ flex: 1, gap: 4 }}>
        {menu.map((m) => (
          <Pressable
            key={m.name}
            accessibilityRole="button"
            accessibilityState={{ selected: !!m.active }}
            disabled={!m.href}
            onPress={() => m.href && router.push(m.href as never)}
            style={{
              minHeight: TOUCH_MIN,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 12,
              borderRadius: 10,
              backgroundColor: m.active ? colors.accentSoft : 'transparent',
            }}
          >
            <Text style={{ fontWeight: m.active ? '700' : '500' }}>{m.name}</Text>
            {m.badge ? <Text variant="subhead">{String(m.badge)}</Text> : null}
          </Pressable>
        ))}
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
        {profile?.name ?? ''}
      </Text>
      <Text variant="footnote" style={{ color: colors.fg2 }}>
        {profileView(profile).line}
      </Text>
    </View>
  );
}

function ClassModeCard() {
  const { colors } = useTheme();
  const router = useRouter();
  const [rec, setRec] = useState(() => ({ ...initialRecording(), elapsedSec: 41 * 60 + 12 }));

  useEffect(() => {
    if (rec.paused) return;
    const id = setInterval(() => setRec((r) => tick(r)), 1000);
    return () => clearInterval(id);
  }, [rec.paused]);

  const btn = {
    minHeight: TOUCH_MIN,
    borderRadius: 22,
    paddingHorizontal: 18,
    justifyContent: 'center' as const,
    backgroundColor: colors.fill,
  };
  return (
    <Card>
      <Text variant="subhead" style={{ color: colors.recFg, fontWeight: '700' }}>
        {rec.paused ? '일시정지 · 회로이론' : '녹음 중 · 회로이론'}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2 }}>
        수업 모드 · 10:30–11:45
      </Text>
      <Text
        variant="largeTitle"
        tabular
        style={{ fontWeight: '700' }}
        accessibilityLabel="경과 시간"
      >
        {formatTimer(rec.elapsedSec)}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2 }}>
        교수님이 말한 마감·시험 변경만 골라내요. 수업 내용은 저장하지 않아요.
      </Text>
      <Text variant="subhead" style={{ fontWeight: '600', marginTop: 8 }}>
        들은 공지 1건 · 수업 끝나고 확인
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/record-done')}
          style={{ ...btn, backgroundColor: colors.recFg }}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>수업 끝</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setRec((r) => togglePause(r))}
          style={btn}
        >
          <Text style={{ fontWeight: '600' }}>{rec.paused ? '다시 듣기' : '일시정지'}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function DetailPanel({ item, onClose }: { item: DeadlineItem; onClose: () => void }) {
  const { colors } = useTheme();
  const link = item.source === 'LMS' ? 'LMS에서 보기 ›' : '원문 보기 ›';
  return (
    <Card>
      <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
        {item.title}
      </Text>
      <Text variant="footnote" style={{ color: colors.fg2, marginTop: 8 }}>
        언제까지
      </Text>
      <Text variant="subhead">{`${item.timeUnknown ? label(item.ymd) : `${label(item.ymd)} ${item.time}`}까지`}</Text>
      <Text variant="footnote" style={{ color: colors.fg2, marginTop: 8 }}>
        왜 나한테
      </Text>
      <Text variant="subhead">{item.why}</Text>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(item.originalUrl)}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>{link}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.fg2 }}>닫기</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function Main({ week }: { week: WeekView | null }) {
  const { colors } = useTheme();
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const now = useData().now();
  const sel = week?.deadlines.find((d) => d.id === selected) ?? null;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24, gap: 16 }}>
      <View style={{ gap: 4 }}>
        <Text variant="title1" style={{ fontWeight: '700' }} accessibilityRole="header">
          {dayTitle(now)}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {week ? headline(week) : ''}
        </Text>
      </View>
      <ClassModeCard />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text variant="title2" style={{ fontWeight: '700' }} accessibilityRole="header">
            이번 주
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {week ? weekRange(week.start) : ''}
          </Text>
        </View>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/plan')}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accentText, fontWeight: '600' }}>주말까지 보기 ›</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(week ? weekColumns(week) : []).map((col) => {
          const off = dDay(col.ymd, now);
          const state = dayState(off);
          return (
            <View key={col.ymd} style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: state === 'today' ? colors.accentSoft : colors.surface2,
                }}
              >
                <Text variant="subhead" style={{ fontWeight: '700' }}>
                  {label(col.ymd)}
                </Text>
                {state === 'today' ? <Text variant="footnote">오늘</Text> : null}
              </View>
              {col.items.length === 0 ? (
                <Text variant="footnote" style={{ color: colors.fg3 }}>
                  {state === 'today' ? '오늘 마감 없음' : '마감 없음'}
                </Text>
              ) : (
                col.items.map((d) => (
                  <Pressable
                    key={d.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selected === d.id }}
                    onPress={() => setSelected((s) => toggleSelect(s, d.id))}
                    style={{
                      padding: 8,
                      borderRadius: 10,
                      backgroundColor: colors.surface,
                      borderWidth: selected === d.id ? 2 : 0,
                      borderColor: colors.accent,
                      gap: 2,
                    }}
                  >
                    <Text variant="footnote" style={{ color: colors.fg2 }}>
                      {d.tag === '선택' ? '선택' : ddayLabel(off)} · {d.source}
                    </Text>
                    <Text variant="subhead" style={{ fontWeight: '700' }}>
                      {d.title}
                    </Text>
                    <Text variant="footnote" style={{ color: colors.fg2 }}>
                      {d.tag === '선택'
                        ? `${label(d.ymd)}까지`
                        : `${d.timeUnknown ? label(d.ymd) : d.time}까지`}
                    </Text>
                  </Pressable>
                ))
              )}
            </View>
          );
        })}
      </View>
      {sel ? <DetailPanel item={sel} onClose={() => setSelected(null)} /> : null}
      <SectionLabel>바뀐 것 · 확인 필요</SectionLabel>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <LectureCard recordingId={MOCK_DONE_ID} />
        </View>
        <View style={{ flex: 1 }}>
          <CheckCard />
        </View>
      </View>
    </ScrollView>
  );
}

function ChatPanel() {
  const { colors } = useTheme();
  const router = useRouter();
  const data = useData();
  const [items, setItems] = useState(CHAT);

  const push = (text: string) => {
    setItems((p) => [...p, { id: `u${p.length}`, kind: 'me', text }]);
    const fixed = padFixedAnswer(text);
    const reply = fixed ? Promise.resolve(fixed) : answer(text, data, data);
    reply.then((r) => setItems((p) => [...p, { id: `a${p.length}`, kind: 'labre', text: r }]));
  };

  const render = (item: ChatItem) => {
    switch (item.kind) {
      case 'date':
        return <DateDivider label={item.label} />;
      case 'chip':
        return <SystemChip label={item.label} />;
      case 'card':
        return null;
      default:
        return <Bubble from={item.kind} text={item.text} time={item.time} />;
    }
  };

  return (
    <View style={{ width: 360, backgroundColor: colors.bg }}>
      <View style={{ padding: 16 }}>
        <Text variant="headline" style={{ fontWeight: '700' }} accessibilityRole="header">
          대화
        </Text>
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          한 대화로 이어져요
        </Text>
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
      <Composer onSend={push} />
    </View>
  );
}

export function PadBoard() {
  const { colors } = useTheme();
  const data = useData();
  const [week, setWeek] = useState<WeekView | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let alive = true;
    data.getWeek().then((w) => alive && setWeek(w));
    data.getProfile().then((p) => alive && setProfile(p));
    return () => {
      alive = false;
    };
  }, [data]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ minHeight: 24, paddingHorizontal: 16, justifyContent: 'center' }}>
        <Text variant="footnote" tabular style={{ color: colors.fg2 }}>
          {clockLabel(data.now())}
        </Text>
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Sidebar profile={profile} />
        <Main week={week} />
        <ChatPanel />
      </View>
    </View>
  );
}
