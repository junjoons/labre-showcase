import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Card, SectionLabel, StatusTag, TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { BottomSheet, EmptyState } from '../../components/input';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TAB_BAR_CLEARANCE } from '../nav/routes';
import { useData } from '../../data';
import type { MemoryOverview } from '../../data';
import { Text, useTheme } from '../../theme';
import {
  DELETE_NOTE,
  groupMemories,
  MEMORY_NOTE,
  UNDO_BAR_MS,
  type MemoryRowView,
} from './memoryModel';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면 코드를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const readQaScene: () => 'undo' | 'erase' | 'detail' | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaMemoryScene') as typeof import('./qaMemoryScene')).readQaMemoryScene
    : () => null;

const DELETE_FAILED = '지우지 못했어요. 다시 시도해 주세요.';
const RESTORE_FAILED = '되돌리지 못했어요. 목록을 다시 불러왔어요.';

function Row({ row, onPress }: { row: MemoryRowView; onPress: (() => void) | null }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${row.body}, ${row.meta}`}
      onPress={onPress ?? undefined}
      style={{
        minHeight: 52,
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: colors.sep,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body">{row.body}</Text>
        {row.seq === null ? null : (
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            {row.meta}
          </Text>
        )}
      </View>
      {row.seq === null ? (
        <StatusTag tone="fill">설정</StatusTag>
      ) : (
        <Icon name="chevron-right" size={18} color={colors.fg3} />
      )}
    </Pressable>
  );
}

export function MemoryScreen() {
  const { colors } = useTheme();
  const data = useData();
  const [overview, setOverview] = useState<MemoryOverview | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // 지운 행은 서버 응답을 기다리지 않고 바로 숨긴다. 실패하면 되살린다.
  const [hidden, setHidden] = useState<number[]>([]);
  const [undo, setUndo] = useState<{ seq: number; deleted: Promise<void> } | null>(null);
  const [detail, setDetail] = useState<MemoryRowView | null>(null);
  const [eraseAll, setEraseAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadFailed(false);
    data.getMemories().then(
      (o) => {
        setHidden([]);
        setOverview(o);
      },
      () => setLoadFailed(true),
    );
  }, [data]);
  useEffect(load, [load]);

  const items = useMemo(
    () => (overview?.items ?? []).filter((m) => !hidden.includes(m.seq)),
    [overview, hidden],
  );
  const groups = useMemo(
    () => (overview ? groupMemories(items, overview.settings) : []),
    [overview, items],
  );

  // 되돌리기 바는 몇 초만 보인다. 지운 것은 서버에서 이미 지워졌고 24시간 안은 되돌릴 수 있다.
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), UNDO_BAR_MS);
    return () => clearTimeout(t);
  }, [undo]);

  const remove = (seq: number) => {
    setDetail(null);
    setError(null);
    setHidden((h) => [...h, seq]);
    const deleted = data.deleteMemory(seq);
    setUndo({ seq, deleted: deleted.catch(() => undefined) });
    deleted.catch(() => {
      setHidden((h) => h.filter((x) => x !== seq));
      setUndo((u) => (u?.seq === seq ? null : u));
      setError(DELETE_FAILED);
    });
  };

  const restore = () => {
    if (!undo) return;
    const { seq, deleted } = undo;
    setUndo(null);
    deleted
      .then(() => data.restoreMemory(seq))
      .then(
        () => setHidden((h) => h.filter((x) => x !== seq)),
        () => {
          setError(RESTORE_FAILED);
          load();
        },
      );
  };

  const removeAll = () => {
    setEraseAll(false);
    setError(null);
    setUndo(null);
    data.deleteAllMemories().then(load, () => setError(DELETE_FAILED));
  };

  // QA 빌드 전용 장면(-qaMemoryScene): 탭 없이 같은 상태를 캡처한다. 일반 번들에서는 scene이 항상 null이다.
  const scene = useRef(readQaScene()).current;
  const sceneDone = useRef(false);
  useEffect(() => {
    if (!scene || !overview || sceneDone.current) return;
    sceneDone.current = true;
    const first = groupMemories(overview.items, overview.settings)[0]?.rows[0];
    const t = setTimeout(() => {
      if (scene === 'erase') setEraseAll(true);
      else if (scene === 'detail' && first) setDetail(first);
      else if (scene === 'undo' && first?.seq != null) remove(first.seq);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview]);

  return (
    <Screen tone="grouped">
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 96, gap: 24 }}
      >
        <View style={{ gap: 6 }}>
          <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
            기억한 내용
          </Text>
          {items.length > 0 ? (
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              {MEMORY_NOTE}
            </Text>
          ) : null}
        </View>

        {error ? (
          <Text variant="subhead" accessibilityRole="alert" style={{ color: colors.destructive }}>
            {error}
          </Text>
        ) : null}

        {loadFailed ? (
          <EmptyState
            icon={<Icon name="alert" size={32} color={colors.fg2} />}
            title="불러오지 못했어요"
            description="잠시 뒤에 다시 시도해 주세요."
            actionLabel="다시 불러오기"
            onAction={load}
          />
        ) : null}

        {overview && items.length === 0 ? (
          <EmptyState
            icon={<Icon name="check" size={32} color={colors.fg2} />}
            title="아직 기억한 게 없어요"
            description={`${MEMORY_NOTE}\n대화에서 "앞으로 답은 짧게 해 줘"처럼 말씀해 보세요.`}
          />
        ) : null}

        {groups.map((g) => (
          <View key={g.key}>
            <SectionLabel>{g.title}</SectionLabel>
            <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
              <View style={{ marginBottom: -1 }}>
                {g.rows.map((r) => (
                  <Row key={r.key} row={r} onPress={r.seq === null ? null : () => setDetail(r)} />
                ))}
              </View>
            </Card>
          </View>
        ))}

        {items.length > 0 ? (
          <View style={{ gap: 8 }}>
            <Text variant="footnote" style={{ color: colors.fg2, paddingHorizontal: 4 }}>
              {DELETE_NOTE}
            </Text>
            <Card>
              <Button
                variant="destructive"
                title="기억 모두 지우기"
                onPress={() => setEraseAll(true)}
              />
            </Card>
          </View>
        ) : null}
      </ScrollView>

      {undo ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: TAB_BAR_CLEARANCE,
            minHeight: TOUCH_MIN + 8,
            borderRadius: 22,
            paddingLeft: 18,
            paddingRight: 6,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.surface2,
            borderWidth: 1,
            borderColor: colors.sep,
          }}
        >
          <Text variant="body" style={{ fontWeight: '600' }}>
            지웠어요
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="되돌리기"
            onPress={restore}
            style={{ minHeight: TOUCH_MIN, paddingHorizontal: 16, justifyContent: 'center' }}
          >
            <Text variant="headline" style={{ color: colors.accentText, fontWeight: '700' }}>
              되돌리기
            </Text>
          </Pressable>
        </View>
      ) : null}

      <BottomSheet
        visible={detail !== null}
        title="이 기억을 지울까요?"
        actionLabel="닫기"
        onAction={() => setDetail(null)}
      >
        <Text variant="body" style={{ marginBottom: 4 }}>
          {detail?.body}
        </Text>
        <Text variant="footnote" style={{ color: colors.fg2, marginBottom: 12 }}>
          {detail?.meta}
          {'\n'}
          {DELETE_NOTE}
        </Text>
        <Button
          variant="destructive"
          title="지우기"
          onPress={() => detail?.seq != null && remove(detail.seq)}
        />
      </BottomSheet>

      <BottomSheet
        visible={eraseAll}
        title="기억을 모두 지울까요?"
        actionLabel="취소"
        onAction={() => setEraseAll(false)}
      >
        <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
          {`기억 ${items.length}개가 모두 지워져요. 되돌릴 수 없어요. ${DELETE_NOTE}`}
        </Text>
        <Button variant="destructive" title="모두 지우기" onPress={removeAll} />
      </BottomSheet>
    </Screen>
  );
}
