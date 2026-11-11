import { NativeTabs } from 'expo-router/native-tabs';
import { TAB_LABEL_STYLE, TAB_TINT, TABS, tabMinimizeBehavior } from '../../features/nav/routes';
import { isRecording } from '../../features/recording/recordingModel';
import { useRecording } from '../../features/recording/RecordingContext';
import { useReduceMotion, useTheme } from '../../theme';
import { TabBarVisibilityProvider } from '../../features/chat/tabBarVisibility';

const [chat, week, record, settings] = TABS;

// 탭 바 4칸(대화·이번 주·녹음·설정). 유리는 시스템이 그린다(직접 그리지 않음).
// 로그인 보호는 루트 _layout의 보호 스택이 이 그룹 전체를 지킨다.
// 승인 카드가 대화 입력창 위에 떠 있는 동안은 탭 바를 내린다(D-91, 대화 화면이 useHideTabBar로 켠다).
export default function TabsLayout() {
  return (
    <TabBarVisibilityProvider>{(hidden) => <Tabs hidden={hidden} />}</TabBarVisibilityProvider>
  );
}

function Tabs({ hidden }: { hidden: boolean }) {
  const { scheme, colors } = useTheme();
  const { session } = useRecording();
  const reduceMotion = useReduceMotion();
  return (
    <NativeTabs
      tintColor={TAB_TINT[scheme]}
      labelStyle={TAB_LABEL_STYLE}
      minimizeBehavior={tabMinimizeBehavior(reduceMotion)}
      badgeBackgroundColor={colors.recFg}
      hidden={hidden}
      disableHiddenAnimation={reduceMotion}
    >
      <NativeTabs.Trigger name={chat.name}>
        <NativeTabs.Trigger.Label>{chat.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={chat.sf} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={week.name}>
        <NativeTabs.Trigger.Label>{week.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={week.sf} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={record.name}>
        <NativeTabs.Trigger.Label>{record.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={record.sf} />
        {/* 녹음 중에는 이 칸에 점 하나(빈 배지) */}
        <NativeTabs.Trigger.Badge hidden={!isRecording(session)} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={settings.name}>
        <NativeTabs.Trigger.Label>{settings.label}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={settings.sf} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
