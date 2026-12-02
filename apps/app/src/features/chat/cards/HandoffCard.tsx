import { useState } from 'react';
import { View } from 'react-native';
import { Card, StatusTag, Button } from '../../../components/display';
import { SPACE, Text, useTheme } from '../../../theme';
import { formatRemaining, handoffCopy } from './taskCardModel';

/**
 * 넘겨받기 카드. 손댈 화면이 살아 있을 때만 '직접 필요'와 라이브 뷰 버튼(D-262).
 * stalled(시간이 지나 대기 상태, 세션 없음)면 딱지·버튼 없이 멈춤 안내만, 빨강 없음.
 * remainingSec은 아는 경우에만(목 대화) 남은 시간 줄을 그린다.
 */
export function HandoffCard({
  reason,
  stalled,
  remainingSec,
  canFinish = false,
  onFinish,
  onOpenLive,
}: {
  reason: string;
  stalled: boolean;
  remainingSec?: number;
  /** 작업이 기다리는 중이라 '다 했어요'를 눌러 이어 가게 할 수 있다(D-279) */
  canFinish?: boolean;
  onFinish?: () => Promise<boolean>;
  onOpenLive: () => void;
}) {
  const { colors } = useTheme();
  const [outcome, setOutcome] = useState<'ok' | 'fail' | null>(null);
  const [busy, setBusy] = useState(false);
  const copy = handoffCopy(reason, stalled, canFinish && Boolean(onFinish), outcome);
  const finish = async () => {
    if (busy || !onFinish) return;
    setBusy(true);
    setOutcome((await onFinish()) ? 'ok' : 'fail');
    setBusy(false);
  };
  return (
    <Card kind="chat">
      {copy.tag ? <StatusTag tone="changed">{copy.tag}</StatusTag> : null}
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: copy.tag ? 10 : 0 }}>
        {copy.title}
      </Text>
      {copy.openLive && remainingSec !== undefined && remainingSec > 0 ? (
        <Text variant="subhead" style={{ color: colors.fg, marginTop: 4 }}>
          {`남은 시간 ${formatRemaining(remainingSec)}`}
        </Text>
      ) : null}
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {copy.body}
      </Text>
      {copy.openLive || copy.finish ? (
        <View style={{ marginTop: SPACE.m, gap: SPACE.s }}>
          {copy.openLive ? <Button title="라이브 뷰로 가기" onPress={onOpenLive} /> : null}
          {copy.finish ? (
            <Button title="다 했어요" disabled={busy} onPress={() => void finish()} />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
