import { Button, Card, StatusTag } from '../../../components/display';
import { Text, useTheme } from '../../../theme';

/** 폰에서 인증을 승인한 뒤 계속을 누르는 대기 카드. 라이브 뷰는 대체 경로다. */
export function EasyAuthCard({
  reason,
  onContinue,
  onOpenLive,
}: {
  reason: string;
  onContinue: () => void;
  onOpenLive: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card kind="chat">
      <StatusTag tone="changed">간편인증</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {reason}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        내가 로그인하려던 사이트가 맞을 때만 휴대폰에서 승인해 주세요. 승인하면 Labre가 이어서
        진행해요.
      </Text>
      <Button title="계속" onPress={onContinue} />
      <Button variant="secondary" title="라이브 뷰로 가기" onPress={onOpenLive} />
    </Card>
  );
}
