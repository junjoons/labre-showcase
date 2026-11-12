import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ROUTINE_LIMIT_TEXT } from '../../../../../packages/shared/src/templates/routine';
import { Button, Card, SectionLabel, StatusTag, TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { BottomSheet, EmptyState, Switch } from '../../components/input';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TAB_BAR_CLEARANCE } from '../nav/routes';
import { useData } from '../../data';
import type { RoutineItem } from '../../data';
import { Text, useTheme } from '../../theme';
import {
  activeCount,
  DEFAULT_NOTE,
  DEFAULT_ROWS,
  DEFAULT_TAG,
  EMPTY_HINT,
  EMPTY_ROW,
  mineLabel,
  ROUTINE_DELETE_FAILED,
  ROUTINE_FAILED,
  ROUTINE_LIMIT,
  ROUTINE_RESTORE_FAILED,
  routineRows,
  UNDO_BAR_MS,
  withStatus,
  type RoutineRowView,
} from './routineModel';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면 코드를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const readQaScene: () => 'off' | 'undo' | 'detail' | null =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaRoutineScene') as typeof import('./qaRoutineScene')).readQaRoutineScene
    : () => null;

function RoutineRow({
  row,
  onOpen,
  onToggle,
}: {
  row: RoutineRowView;
  onOpen: () => void;
  onToggle: (on: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        minHeight: 64,
        paddingLeft: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: colors.sep,
      }}
    >
      <Pressable
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${row.title}, ${row.description}, ${row.next}`}
        onPress={onOpen}
        style={{ flex: 1, paddingVertical: 10, paddingRight: 12, gap: 2 }}
      >
        <Text variant="body" style={{ color: row.on ? colors.fg : colors.fg2 }}>
          {row.title}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {row.description}
        </Text>
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          {row.next}
        </Text>
      </Pressable>
      <Switch label={`${row.title} 켜기`} value={row.on} onChange={onToggle} />
    </View>
  );
}

export function RoutinesScreen() {
  const { colors } = useTheme();
  const data = useData();
  const [items, setItems] = useState<RoutineItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [undo, setUndo] = useState<{ seq: number; deleted: Promise<void> } | null>(null);
  const [detail, setDetail] = useState<RoutineRowView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadFailed(false);
    data.getRoutines().then(setItems, () => setLoadFailed(true));
  }, [data]);
  useEffect(load, [load]);

  const rows = useMemo(() => routineRows(items ?? []), [items]);
  const active = activeCount(items ?? []);

  // 되돌리기 바는 몇 초만 보인다. 지운 것은 서버에서 이미 지워졌고 24시간 안은 되돌릴 수 있다.
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), UNDO_BAR_MS);
    return () => clearTimeout(t);
  }, [undo]);

  // 켜기·끄기: 바로 보이게 하고, RPC가 실패하면 원래 상태로 돌리고 한 줄 알린다.
  const toggle = (seq: number, on: boolean) => {
    setError(null);
    if (on && active >= ROUTINE_LIMIT) {
      setError(ROUTINE_LIMIT_TEXT);
      return;
    }
    const to = on ? 'active' : 'paused';
    const before = items;
    setItems((cur) => (cur ? withStatus(cur, seq, to) : cur));
    data.setRoutineStatus(seq, to).catch(() => {
      setItems(before);
      setError(ROUTINE_FAILED);
    });
  };

  const remove = (seq: number) => {
    setDetail(null);
    setError(null);
    const before = items;
    setItems((cur) => (cur ? withStatus(cur, seq, 'cancelled') : cur));
    const deleted = data.setRoutineStatus(seq, 'cancelled');
    setUndo({ seq, deleted: deleted.catch(() => undefined) });
    deleted.catch(() => {
      setItems(before);
      setUndo((u) => (u?.seq === seq ? null : u));
      setError(ROUTINE_DELETE_FAILED);
    });
  };

  const restore = () => {
    if (!undo) return;
    const { seq, deleted } = undo;
    setUndo(null);
    deleted
      .then(() => data.setRoutineStatus(seq, 'active'))
      .then(load, () => {
        setError(ROUTINE_RESTORE_FAILED);
        load();
      });
  };

  // QA 빌드 전용 장면(-qaRoutineScene): 탭 없이 같은 상태를 캡처한다. 일반 번들에서는 scene이 항상 null이다.
  const scene = useRef(readQaScene()).current;
  const sceneDone = useRef(false);
  useEffect(() => {
    if (!scene || !items || sceneDone.current) return;
    sceneDone.current = true;
    const first = routineRows(items).find((r) => r.on);
    const t = setTimeout(() => {
      if (scene === 'detail' && first) setDetail(first);
      else if (scene === 'off' && first) toggle(first.seq, false);
      else if (scene === 'undo' && first) remove(first.seq);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  return (
    <Screen tone="grouped">
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 96, gap: 24 }}
      >
        <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
          알림 루틴
        </Text>

        <View>
          <SectionLabel>기본 알림</SectionLabel>
          <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
            <View style={{ marginBottom: -1 }}>
              {DEFAULT_ROWS.map((r) => (
                <View
                  key={r.key}
                  accessible
                  accessibilityLabel={`${r.title}, ${r.description}`}
                  style={{
                    minHeight: 60,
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
                    <Text variant="body">{r.title}</Text>
                    <Text variant="subhead" style={{ color: colors.fg2 }}>
                      {r.description}
                    </Text>
                  </View>
                  <StatusTag tone="fill">{DEFAULT_TAG}</StatusTag>
                </View>
              ))}
            </View>
          </Card>
          <Text
            variant="footnote"
            style={{ color: colors.fg2, marginTop: 8, paddingHorizontal: 4 }}
          >
            {DEFAULT_NOTE}
          </Text>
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

        {items ? (
          <View>
            <SectionLabel>{mineLabel(active)}</SectionLabel>
            {rows.length === 0 ? (
              <Card>
                <Text variant="subhead" style={{ color: colors.fg2 }}>
                  {EMPTY_ROW}
                </Text>
              </Card>
            ) : (
              <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
                <View style={{ marginBottom: -1 }}>
                  {rows.map((r) => (
                    <RoutineRow
                      key={r.key}
                      row={r}
                      onOpen={() => setDetail(r)}
                      onToggle={(on) => toggle(r.seq, on)}
                    />
                  ))}
                </View>
              </Card>
            )}
            <Text
              variant="footnote"
              style={{ color: colors.fg2, marginTop: 8, paddingHorizontal: 4 }}
            >
              {EMPTY_HINT}
            </Text>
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
        title="이 루틴을 지울까요?"
        actionLabel="닫기"
        onAction={() => setDetail(null)}
      >
        <Text variant="body" style={{ marginBottom: 4 }}>
          {detail?.title}
        </Text>
        <Text variant="footnote" style={{ color: colors.fg2, marginBottom: 12 }}>
          {detail?.description}
          {'\n'}
          지운 뒤 하루 안에는 되돌릴 수 있어요.
        </Text>
        <Button variant="destructive" title="지우기" onPress={() => detail && remove(detail.seq)} />
      </BottomSheet>
    </Screen>
  );
}
