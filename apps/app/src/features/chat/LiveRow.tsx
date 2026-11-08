import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import type { SupabaseProvider } from '../../data';
import { ApprovalCard } from './cards/ApprovalCard';
import { EasyAuthCard } from './cards/EasyAuthCard';
import { HandoffCard } from './cards/HandoffCard';
import { OtpCard } from './cards/OtpCard';
import { ResultCard } from './cards/ResultCard';
import { TaskCard } from './cards/TaskCard';
import { Bubble, TypingBubble } from './Bubble';
import { toApprovalScope, type LiveItem } from './liveModel';
import { MotionRow } from './motion';

/** 행이 쓰는 동작. 화면이 한 번만 만들어 넘기므로 행 props가 바뀌지 않는다 */
export interface RowActions {
  live: SupabaseProvider | null;
  openLive: (taskId: string | null) => void;
}

function Content({ item, actions }: { item: LiveItem; actions: RowActions }) {
  const { live, openLive } = actions;
  switch (item.kind) {
    case 'me':
    case 'labre':
      return (
        <Bubble
          from={item.kind}
          text={item.text}
          read={'read' in item && item.read}
          plain={item.kind === 'labre' && item.plain}
        />
      );
    case 'typing':
      return <TypingBubble />;
    case 'task':
      return (
        <TaskCard
          title={item.title}
          steps={item.steps}
          onStop={() => void live!.cancelTask(item.taskId)}
        />
      );
    case 'approval':
      return (
        <ApprovalCard
          what={item.what}
          where={item.where}
          value=""
          aiUse={item.aiUse}
          // 승인 뒤에도 대화에 머문다: 진행 단계와 결과 카드가 이어서 올라온다.
          onApprove={(scope) =>
            void live!.respondApproval(item.approvalId, 'approved', toApprovalScope(scope))
          }
          onDeny={() => void live!.respondApproval(item.approvalId, 'denied')}
        />
      );
    case 'handoff':
      return (
        <HandoffCard
          reason={item.reason}
          remainingSec={0}
          onOpenLive={() => openLive(item.taskId)}
        />
      );
    case 'otp':
      return (
        <OtpCard
          reason={item.reason}
          onSubmit={(code) => live!.submitOtp(item.approvalId, code)}
          onOpenLive={() => openLive(item.taskId)}
        />
      );
    case 'easy_auth':
      return (
        <EasyAuthCard
          reason={item.reason}
          onContinue={() => void live!.respondApproval(item.approvalId, 'approved')}
          onOpenLive={() => openLive(item.taskId)}
        />
      );
    case 'result':
      return <ResultCard title={item.title} plain={item.plain} />;
  }
}

/**
 * 실제 대화의 한 행. memo라서 item 객체(내용이 같으면 이전 객체를 재사용)·highlighted·fresh·actions가
 * 그대로면 메시지 하나가 들어와도 다시 그리지 않는다.
 */
export const LiveRow = memo(function LiveRow({
  item,
  highlighted,
  fresh,
  actions,
}: {
  item: LiveItem;
  highlighted: boolean;
  fresh: boolean;
  actions: RowActions;
}) {
  const { colors } = useTheme();
  return (
    <MotionRow kind={item.kind} fresh={fresh}>
      <View
        style={{
          borderWidth: 2,
          borderRadius: 18,
          borderColor: highlighted ? colors.accent : 'transparent',
        }}
      >
        <Content item={item} actions={actions} />
      </View>
    </MotionRow>
  );
});
