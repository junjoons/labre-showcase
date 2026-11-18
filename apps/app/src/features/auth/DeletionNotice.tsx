import { Text, useTheme } from '../../theme';
import { useDeletionNotice } from './deletionNoticeStore';

/** 계정 삭제를 접수한 직후 첫 화면에만 보이는 한 줄. 없으면 아무것도 그리지 않는다. */
export function DeletionNotice() {
  const { colors } = useTheme();
  const text = useDeletionNotice();
  if (!text) return null;
  return (
    <Text variant="subhead" style={{ color: colors.fg2 }} accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}
