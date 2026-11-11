import { View } from 'react-native';
import { Button } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import type { TaskStep } from './taskCardModel';
import { TaskTimeline } from './TaskTimeline';

/**
 * 작업 진행 카드(받은 말풍선 색, 모서리 22). 단계 기록 + 라이브 뷰·중지.
 * 그 작업의 승인이 대기 중이면 버튼을 숨긴다(actions=false): 위쪽 '작업 중' 칩과 승인 카드의 취소가 맡는다.
 */
export function TaskCard({
  title,
  steps,
  actions = true,
  onOpenLive,
  onStop,
}: {
  title: string;
  steps: TaskStep[];
  actions?: boolean;
  onOpenLive?: () => void;
  onStop: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.bubbleIn, borderRadius: 22, padding: 16, gap: 10 }}>
      <View style={{ gap: 2 }}>
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          작업 진행
        </Text>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {title}
        </Text>
      </View>
      <TaskTimeline steps={steps} />
      {actions ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {onOpenLive ? (
            <Button variant="secondary" title="라이브 뷰" onPress={onOpenLive} />
          ) : null}
          <Button variant="secondary" title="중지" onPress={onStop} />
        </View>
      ) : null}
    </View>
  );
}
