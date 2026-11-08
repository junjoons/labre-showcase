import { useTheme, Text } from '../../../theme';
import { BottomSheet } from '../../../components/input';
import { Button } from '../../../components/display';

// O-02 구독 해지 확인. 해지하면 알림톡은 꺼지고 Plus는 4월 1일까지 남는다.
export function CancelPlusSheet({
  visible,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} title="구독을 해지할까요?" actionLabel="취소" onAction={onClose}>
      <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
        지금 해지하면 4월 1일까지 Plus를 쓸 수 있어요. 이후 무료로 바뀌고, 마감 알림은 계속 받아요.
      </Text>
      <Button variant="destructive" title="해지하기" onPress={onConfirm} />
    </BottomSheet>
  );
}
