import { memo, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import type {
  SchoolLoginCardSite,
  SchoolLoginCardVariant,
} from '../../../../../packages/shared/src/schema/school-login-card';
import { useTheme } from '../../theme';
import type { SupabaseProvider } from '../../data';
import { ApprovalCard } from './cards/ApprovalCard';
import { DeadlineListCard } from './cards/DeadlineListCard';
import { DeadlineSavedCard } from './cards/DeadlineSavedCard';
import { EasyAuthCard } from './cards/EasyAuthCard';
import { HandoffCard } from './cards/HandoffCard';
import { LectureCard } from './cards/LectureCard';
import { MemoryForgottenChip, MemorySavedChip } from './cards/MemoryChips';
import { OfferCard } from './cards/OfferCard';
import { OtpCard } from './cards/OtpCard';
import { RoutineCancelledCard, RoutineSavedCard } from './cards/RoutineCards';
import { ResultCard } from './cards/ResultCard';
import { SchoolLoginCard, type SchoolLoginTake } from './cards/SchoolLoginCard';
import { SubmissionsCard } from './cards/SubmissionsCard';
import { TaskCard } from './cards/TaskCard';
import { Bubble, TypingBubble } from './Bubble';
import { taskActionsVisible, taskStatusLine, type LiveItem } from './liveModel';
import type { ApprovalScope } from './cards/taskCardModel';
import { MotionRow } from './motion';
import { StepsFold } from './steps/StepsFold';
import { stepsActions } from './steps/stepsActions';
import type { StepsOpenStore } from './steps/useStepsOpen';

/** 카드 한 장이 어느 계정을 겨냥하는지(처리기가 사이트·주소·종류를 알도록) */
export interface SchoolLoginTarget {
  cardId: string;
  site: SchoolLoginCardSite;
  origin?: string;
  variant: SchoolLoginCardVariant;
}

/** 대화 안 계정 연결 카드 처리기(D-318이 연결, D-621에서 사이트별). 없으면 카드 버튼이 막힌다 */
export interface SchoolLoginActions {
  onConnect?: (target: SchoolLoginTarget, take: SchoolLoginTake) => void;
  onLater?: (target: SchoolLoginTarget) => void;
  /** error·saving·onOpenVault가 속한 카드. 없으면 모든 카드에 그대로 보인다 */
  busyCardId?: string | null;
  error?: string | null;
  saving?: boolean;
  onOpenVault?: () => void;
  /** 접힌 '연결됨' 줄의 '연결된 계정 보기 ›' */
  onOpenAccounts?: () => void;
  /** fix_password 머리에 보일 아이디 힌트(이 기기 메모에서) */
  hintFor?: (target: SchoolLoginTarget) => string | undefined;
  /** 카드 칸 초점(D-622). 화면이 입력창·탭 바를 숨기고 카드를 키보드 위로 올린다 */
  onFieldFocusChange?: (focused: boolean) => void;
  onButtonLayout?: (measure: (() => Promise<number>) | null) => void;
}

/** 행이 쓰는 동작. 화면이 한 번만 만들어 넘기므로 행 props가 바뀌지 않는다 */
export interface RowActions {
  live: SupabaseProvider | null;
  openLive: (taskId: string | null) => void;
  /** 승인 응답. 실제 대화는 approvals 행을 쓰고, QA 장면은 고정 스냅샷에서 행을 뺀다 */
  respond: (approvalId: string, decision: 'approved' | 'denied', scope?: ApprovalScope) => void;
  cancelTask: (taskId: string) => void;
  /** 제안 카드 버튼이 학생 말로 텍스트를 보낸다(입력창 글·첨부는 건드리지 않음). 실패·보류면 false */
  send: (text: string) => Promise<boolean>;
  /** 입력창 위에 떠 있는 승인. 그 작업의 카드 버튼을 숨긴다 */
  docked: { taskId: string | null } | null;
  schoolLogin?: SchoolLoginActions;
  /** '라브레가 한 일' 묶음의 열림 상태(학생이 누른 값). 화면 단위라 행이 다시 그려져도 유지된다 */
  stepsOpen: StepsOpenStore;
  /** 머리 줄을 누르기 직전: 목록이 그 줄을 제자리에 두고 펼쳐지도록 화면이 위치를 붙든다 */
  holdSteps: (workRef: string) => void;
}

/** 열림은 학생이 누른 값(화면 단위 보관)이 이기고, 안 눌렀으면 StepsFold가 상태를 보고 정한다. */
function StepsRow({
  item,
  actions,
}: {
  item: Extract<LiveItem, { kind: 'steps' }>;
  actions: RowActions;
}) {
  const { view, task } = item;
  const { stepsOpen, holdSteps, openLive, cancelTask, docked } = actions;
  const userOpen = useSyncExternalStore(stepsOpen.subscribe, () => stepsOpen.get(view.workRef));
  const taskId = task?.taskId ?? null;
  const act = stepsActions({
    view,
    task: taskId,
    docked,
    stalled: task?.stalled ?? false,
    live: task?.live ?? false,
    hasOpenLive: Boolean(openLive),
    hasStop: Boolean(cancelTask),
  });
  return (
    <StepsFold
      view={view}
      userOpen={userOpen}
      onToggle={(open) => {
        holdSteps(view.workRef);
        stepsOpen.set(view.workRef, open);
      }}
      nowMs={Date.now()}
      onStop={taskId && act.showStop ? () => cancelTask(taskId) : undefined}
      openLiveLineKey={taskId && act.showOpenLive ? act.openLiveLineKey : null}
      onOpenLive={
        taskId && act.showOpenLive && act.openLiveLineKey ? () => openLive(taskId) : undefined
      }
    />
  );
}

function Content({
  item,
  actions,
  status,
}: {
  item: LiveItem;
  actions: RowActions;
  status: boolean;
}) {
  const { live, openLive, respond } = actions;
  switch (item.kind) {
    case 'me':
    case 'labre':
      return (
        <Bubble
          from={item.kind}
          text={item.text}
          read={'read' in item && item.read}
          plain={item.kind === 'labre' && item.plain}
          status={status}
        />
      );
    case 'typing':
      return <TypingBubble />;
    case 'steps':
      return <StepsRow item={item} actions={actions} />;
    case 'task':
      return (
        <TaskCard
          title={item.title}
          line={taskStatusLine(item.stalled, item.live)}
          actions={taskActionsVisible(item.taskId, actions.docked)}
          handoffLive={item.live}
          stage={item.stage}
          block={item.block}
          startedAtMs={item.startedAtMs}
          onOpenLive={item.live ? () => openLive(item.taskId) : undefined}
          onStop={() => actions.cancelTask(item.taskId)}
        />
      );
    case 'approval':
      return (
        // 가장 최근 대기 승인은 입력창 위에 선다(ChatScreen). 여기는 그보다 앞서 쌓인 대기 승인이다.
        <ApprovalCard
          what={item.what}
          where={item.where}
          values={item.values}
          reason={item.reason}
          aiUse={item.aiUse}
          onApprove={(scope) => respond(item.approvalId, 'approved', scope)}
          onDeny={() => respond(item.approvalId, 'denied')}
        />
      );
    case 'handoff':
      return (
        <HandoffCard
          reason={item.reason}
          stalled={item.stalled}
          canFinish={item.finishable && Boolean(live) && Boolean(item.taskId)}
          onFinish={() => live!.handoffFinish(item.taskId!)}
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
      return <ResultCard title={item.title} plain={item.plain} done={item.done} />;
    case 'memory_saved':
      return <MemorySavedChip body={item.body} />;
    case 'memory_forgotten':
      return <MemoryForgottenChip id={item.id} refs={item.refs} undo={item.undo} />;
    case 'routine_saved':
      return (
        <RoutineSavedCard
          id={item.id}
          refId={item.ref}
          description={item.description}
          nextRuns={item.nextRuns}
          paused={item.status === 'paused'}
        />
      );
    case 'routine_cancelled':
      return <RoutineCancelledCard id={item.id} refId={item.ref} />;
    case 'lecture':
      return <LectureCard recordingId={item.recordingId} />;
    case 'deadlines':
      return (
        <DeadlineListCard sections={item.sections} footer={item.footer} period={item.period} />
      );
    case 'deadline_saved':
      return (
        <DeadlineSavedCard
          title={item.title}
          course={item.course}
          dueAt={item.dueAt}
          timeUnknown={item.timeUnknown}
        />
      );
    case 'submissions':
      return <SubmissionsCard items={item.items} />;
    case 'offer':
      return <OfferCard text={item.text} op={item.op} state={item.state} onSend={actions.send} />;
    case 'school_login': {
      const sl = actions.schoolLogin;
      const target: SchoolLoginTarget = {
        cardId: item.cardId,
        site: item.site,
        ...(item.origin !== undefined ? { origin: item.origin } : {}),
        variant: item.variant,
      };
      // 저장 중·오류는 누른 카드에만 보인다(카드가 둘이어도 서로 번지지 않는다)
      const mine = sl?.busyCardId == null || sl.busyCardId === item.cardId;
      return (
        <SchoolLoginCard
          site={item.site}
          origin={item.origin}
          variant={item.variant}
          by={item.by}
          hint={sl?.hintFor?.(target)}
          state={item.state}
          onConnect={sl?.onConnect ? (take) => sl.onConnect!(target, take) : undefined}
          onLater={sl?.onLater ? () => sl.onLater!(target) : undefined}
          error={mine ? sl?.error : null}
          saving={mine ? sl?.saving : false}
          onOpenVault={mine ? sl?.onOpenVault : undefined}
          onOpenAccounts={sl?.onOpenAccounts}
          onFieldFocusChange={sl?.onFieldFocusChange}
          onButtonLayout={sl?.onButtonLayout}
        />
      );
    }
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
  status,
  actions,
}: {
  item: LiveItem;
  highlighted: boolean;
  fresh: boolean;
  /** 작업 카드 바로 위 한 문장 상태 안내(17/24) */
  status: boolean;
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
        <Content item={item} actions={actions} status={status} />
      </View>
    </MotionRow>
  );
});
