import { useTheme, Text } from '../../../theme';
import { BottomSheet } from '../../../components/input';
import { Button } from '../../../components/display';

// O-03 데이터 삭제 확인. 되돌릴 수 없다. 시트 바깥 탭으로 닫히지 않는다.
export function EraseDataSheet({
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
    <BottomSheet
      visible={visible}
      title="데이터를 모두 지울까요?"
      actionLabel="취소"
      onAction={onClose}
    >
      <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
        연결한 계정과 금고, 클라우드 브라우저 로그인, 학과·학년, 마감, 대화, 메모리, 알림 기록이
        지워지고 처음 화면으로 돌아가요. 비밀번호 사용 기록만 보안 확인을 위해 1년 보관한 뒤 지워요.
        이 기록에 비밀번호 값은 없어요. 되돌릴 수 없어요.
      </Text>
      <Button variant="destructive" title="모두 삭제" onPress={onConfirm} />
    </BottomSheet>
  );
}
