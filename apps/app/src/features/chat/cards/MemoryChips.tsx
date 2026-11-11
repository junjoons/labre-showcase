import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { parseMemoryRefs } from '../../memory/memoryModel';

function Chip({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'center',
        maxWidth: 340,
        minHeight: 28,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: 14,
        paddingVertical: 4,
        paddingHorizontal: 12,
        backgroundColor: colors.fill,
      }}
    >
      {children}
    </View>
  );
}

function ChipButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
      onPress={onPress}
    >
      <Text variant="footnote" style={{ color: colors.accentText, fontWeight: '700' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** "기억했어요 · <내용> [보기]". 날짜 없음. 보기는 기억 화면으로 간다. */
export function MemorySavedChip({ body }: { body: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Chip>
      <Text variant="footnote" numberOfLines={2} style={{ color: colors.fg2, flexShrink: 1 }}>
        {`기억했어요 · ${body}`}
      </Text>
      <ChipButton
        label="보기"
        onPress={() => router.push('/settings/memory', { withAnchor: true })}
      />
    </Chip>
  );
}

type Undo = 'idle' | 'busy' | 'done' | 'failed';
// 행이 화면 밖으로 나갔다 돌아와도 되돌린 칩이 다시 눌리지 않게 메시지 id로 기억한다.
const undone = new Set<string>();

/** "잊었어요 [되돌리기]". 되돌리기는 지운 기억 전부를 memory_user_restore로 되살린다(24시간 안). */
export function MemoryForgottenChip({
  id,
  refs,
  undo,
}: {
  id: string;
  refs: string[];
  undo: boolean;
}) {
  const { colors } = useTheme();
  const data = useData();
  const [state, setState] = useState<Undo>(undone.has(id) ? 'done' : 'idle');
  const restore = () => {
    setState('busy');
    Promise.all(parseMemoryRefs(refs).map((seq) => data.restoreMemory(seq))).then(
      () => {
        undone.add(id);
        setState('done');
      },
      () => setState('failed'),
    );
  };
  const label =
    state === 'done'
      ? '되돌렸어요'
      : state === 'failed'
        ? '되돌리지 못했어요'
        : state === 'busy'
          ? '되돌리는 중이에요'
          : '잊었어요';
  return (
    <Chip>
      <Text variant="footnote" style={{ color: colors.fg2, flexShrink: 1 }}>
        {label}
      </Text>
      {undo && state === 'idle' ? <ChipButton label="되돌리기" onPress={restore} /> : null}
    </Chip>
  );
}
