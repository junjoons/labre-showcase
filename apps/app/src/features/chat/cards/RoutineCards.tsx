import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, StatusTag } from '../../../components/display';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { nextRunsLine, parseRoutineRef } from '../../routines/routineModel';

// 행이 화면 밖으로 나갔다 돌아와도 끈 카드·되돌린 카드가 다시 눌리지 않게 메시지 id로 기억한다.
const turnedOff = new Set<string>();
const restored = new Set<string>();

type Busy = 'idle' | 'busy' | 'failed';

/** "알림을 만들었어요" 카드: 설명, 다음 실행 최대 3회, [끄기] [알림·루틴 보기]. 끄면 RPC 뒤 꺼짐 표시. */
export function RoutineSavedCard({
  id,
  refId,
  description,
  nextRuns,
  paused,
}: {
  id: string;
  refId: string;
  description: string;
  nextRuns: string[];
  paused: boolean;
}) {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [off, setOff] = useState(paused || turnedOff.has(id));
  const [busy, setBusy] = useState<Busy>('idle');
  const seq = parseRoutineRef(refId);
  const turnOff = () => {
    if (seq === null) return;
    setBusy('busy');
    data.setRoutineStatus(seq, 'paused').then(
      () => {
        turnedOff.add(id);
        setOff(true);
        setBusy('idle');
      },
      () => setBusy('failed'),
    );
  };
  const next = off ? null : nextRunsLine(nextRuns);
  return (
    <Card kind="chat">
      <StatusTag tone="fill">{off ? '꺼짐' : '알림'}</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {description}
      </Text>
      {next ? (
        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
          {next}
        </Text>
      ) : null}
      {busy === 'failed' ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{ color: colors.destructive, marginTop: 6 }}
        >
          끄지 못했어요. 다시 시도해 주세요.
        </Text>
      ) : null}
      <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {off ? null : (
          <Button
            variant="secondary"
            title={busy === 'busy' ? '끄는 중' : '끄기'}
            disabled={busy === 'busy' || seq === null}
            onPress={turnOff}
          />
        )}
        <Button
          variant="ghost"
          title="알림·루틴 보기"
          onPress={() => router.push('/settings/routines', { withAnchor: true })}
        />
      </View>
    </Card>
  );
}

/** "알림을 취소했어요 [되돌리기]". 되돌리기는 routine_user_set_status(active)로 24시간 안에만 된다. */
export function RoutineCancelledCard({ id, refId }: { id: string; refId: string }) {
  const { colors } = useTheme();
  const data = useData();
  const [done, setDone] = useState(restored.has(id));
  const [busy, setBusy] = useState<Busy>('idle');
  const seq = parseRoutineRef(refId);
  const restore = () => {
    if (seq === null) return;
    setBusy('busy');
    data.setRoutineStatus(seq, 'active').then(
      () => {
        restored.add(id);
        setDone(true);
        setBusy('idle');
      },
      () => setBusy('failed'),
    );
  };
  return (
    <Card kind="chat">
      <StatusTag tone="fill">{done ? '되돌림' : '취소'}</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {done ? '알림을 되돌렸어요' : '알림을 취소했어요'}
      </Text>
      {busy === 'failed' ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{ color: colors.destructive, marginTop: 6 }}
        >
          되돌리지 못했어요. 하루가 지났거나 켜진 알림이 10개예요.
        </Text>
      ) : null}
      {done ? null : (
        <View style={{ marginTop: 12 }}>
          <Button
            variant="secondary"
            title={busy === 'busy' ? '되돌리는 중' : '되돌리기'}
            disabled={busy === 'busy' || seq === null}
            onPress={restore}
          />
        </View>
      )}
    </Card>
  );
}
