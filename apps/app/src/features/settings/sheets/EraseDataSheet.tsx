import { useTheme, Text } from '../../../theme';
import { BottomSheet } from '../../../components/input';

// O-03 데이터 삭제 확인(계정 삭제 포함). 되돌릴 수 없다. 시트 바깥 탭으로 닫히지 않는다.
// 행동 위계(D-258): 빨강 채움 '모두 삭제' 한 번 + 맨 아래 회색 '취소'.
// 본문은 DECISIONS O-03 문구 그대로(QA가 비교한다). 지워지는 것 목록과 재인증 안내는 따로 한 줄씩 덧붙인다.
// D-259: 본문 앞 굵은 한 줄 'Labre 계정도 함께 지워져요.' 이 버튼이 계정 삭제라는 것은 D-10(서버 계정 삭제 줄)·D-229(앱 흐름)에서 정해졌다.
export function EraseDataSheet({
  visible,
  busy = false,
  error = null,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  /** 재인증·접수 중이면 버튼을 막는다. */
  busy?: boolean;
  /** 실패 문구. 아무것도 지우지 않았다는 말이 들어 있다. */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  return (
    <BottomSheet
      visible={visible}
      title="데이터를 모두 지울까요?"
      action={{
        label: busy ? '삭제하는 중…' : '모두 삭제',
        tone: 'destructive',
        disabled: busy,
        onPress: onConfirm,
      }}
      cancelLabel="취소"
      onCancel={() => !busy && onClose()}
    >
      <Text variant="subhead" style={{ fontWeight: '600', marginBottom: 8 }}>
        Labre 계정도 함께 지워져요.
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
        연결한 계정과 금고, 클라우드 브라우저 로그인, 학과·학년, 마감, 대화, 메모리, 알림 기록이
        지워지고 처음 화면으로 돌아가요. 비밀번호 사용 기록만 보안 확인을 위해 1년 보관한 뒤 지워요.
        이 기록에 비밀번호 값은 없어요. 되돌릴 수 없어요.
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginBottom: 8 }}>
        지워지는 것: 대화, 마감·출결, 저장한 LMS 글, 수업 녹음과 정리, 금고 항목, 그리고 계정
        자체예요. 이 폰의 녹음 파일과 금고 열쇠도 지워져요. 받아쓰기 업체가 가진 사본은 업체 보관
        기간(최대 3개월)이 지나야 지워져요. 확인하면 Apple로 다시 로그인해 본인인지 확인해요.
      </Text>
      {error ? (
        <Text
          variant="subhead"
          style={{ color: colors.destructive, marginBottom: 8 }}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </BottomSheet>
  );
}
