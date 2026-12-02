import { View } from 'react-native';
import { Button } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import { taskCardView } from './taskCardModel';

/**
 * 작업 진행 카드(받은 말풍선 색, 모서리 22). 제목 + 한 줄 상태 + 라이브 뷰·중지.
 * 단계 목록은 그리지 않는다(D-262, 내부 도구 이름이 보이지 않게). 라이브 뷰는 볼 화면이 있을 때만(onOpenLive).
 * 그 작업의 승인이 대기 중이거나(actions=false) 멈춘 작업(line=null, D-295)이면 상태 줄·버튼을 숨긴다.
 */
export function TaskCard({
  title,
  line,
  actions = true,
  handoffLive = false,
  onOpenLive,
  onStop,
}: {
  title: string;
  line?: string | null;
  actions?: boolean;
  /** 같은 작업의 넘겨받기 카드가 살아 있다. 라이브 뷰 버튼은 그 카드에만 둔다(D-296) */
  handoffLive?: boolean;
  onOpenLive?: () => void;
  onStop?: () => void;
}) {
  const { colors } = useTheme();
  const view = taskCardView({
    line,
    actions,
    hasOpenLive: Boolean(onOpenLive),
    handoffLive,
    hasStop: Boolean(onStop),
  });
  const hasButtons = view.showOpenLive || view.showStop;
  return (
    <View style={{ backgroundColor: colors.bubbleIn, borderRadius: 22, padding: 16, gap: 10 }}>
      <View style={{ gap: 2 }}>
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          작업 진행
        </Text>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {title}
        </Text>
        {view.line ? (
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            {view.line}
          </Text>
        ) : null}
      </View>
      {hasButtons ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {view.showOpenLive && onOpenLive ? (
            <Button variant="secondary" title="라이브 뷰" onPress={onOpenLive} />
          ) : null}
          {view.showStop && onStop ? (
            <Button variant="secondary" title="중지" onPress={onStop} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
