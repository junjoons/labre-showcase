import { Card, StatusTag, Button } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import { formatRemaining } from './taskCardModel';

export function HandoffCard({
  reason,
  remainingSec,
  onOpenLive,
}: {
  reason: string;
  remainingSec: number;
  onOpenLive: () => void;
}) {
  const { colors } = useTheme();
  const expired = remainingSec <= 0;
  return (
    <Card kind="chat">
      <StatusTag tone="changed">직접 필요</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {reason}
      </Text>
      <Text variant="subhead" style={{ color: expired ? colors.fg2 : colors.fg, marginTop: 4 }}>
        {expired
          ? '시간이 지나 작업을 대기 상태로 두었어요'
          : `남은 시간 ${formatRemaining(remainingSec)}`}
      </Text>
      {expired ? null : (
        <>
          <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
            끝내면 Labre가 이어서 진행해요.
          </Text>
          <Button title="라이브 뷰로 가기" onPress={onOpenLive} />
        </>
      )}
    </Card>
  );
}
