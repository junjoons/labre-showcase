import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { TAB_TINT, TABS, tabBarHiddenAt, tabMinimizeBehavior } from '../../features/nav/routes';
import { TAB_ICONS } from '../../features/nav/tabIcons';
import { useRecordingActive } from '../../features/recording/RecordingContext';
import { useReduceMotion, useTheme } from '../../theme';
import { TabBarVisibilityProvider } from '../../features/chat/tabBarVisibility';

// 탭 바 4칸(대화·이번 주·녹음·설정). 유리는 시스템이 그린다(직접 그리지 않음).
// 글자 없이 아이콘만(D-159, 주인 11/14). 칸 이름은 화면 낭독(accessibilityLabel)으로만 남고, 선택 칸은 시스템 알약 + 초록 + 채운 아이콘으로 구분된다.
// 로그인 보호는 루트 _layout의 보호 스택이 이 그룹 전체를 지킨다.
// 승인 카드가 대화 입력창 위에 떠 있는 동안은 탭 바를 내린다(D-91, 대화 화면이 useHideTabBar로 켠다).
// 설정 아래 하위 화면(기억·알림 루틴·금고)에서도 내린다(D-258, tabBarHiddenAt). 뒤로 가면 다시 보인다.
export default function TabsLayout() {
  return (
    <TabBarVisibilityProvider>{(hidden) => <Tabs hidden={hidden} />}</TabBarVisibilityProvider>
  );
}

function Tabs({ hidden }: { hidden: boolean }) {
  const { scheme, colors } = useTheme();
  const recording = useRecordingActive();
  const reduceMotion = useReduceMotion();
  const sub = tabBarHiddenAt(usePathname());
  return (
    <NativeTabs
      tintColor={TAB_TINT[scheme]}
      minimizeBehavior={tabMinimizeBehavior(reduceMotion)}
      badgeBackgroundColor={colors.recFg}
      hidden={hidden || sub}
      disableHiddenAnimation={reduceMotion}
    >
      {TABS.map((t) => (
        <NativeTabs.Trigger key={t.name} name={t.name} accessibilityLabel={t.label}>
          <NativeTabs.Trigger.Label hidden />
          <NativeTabs.Trigger.Icon src={TAB_ICONS[t.name]} renderingMode="template" />
          {/* 녹음 중에는 녹음 칸에 점 하나(빈 배지) */}
          {t.name === 'record' ? <NativeTabs.Trigger.Badge hidden={!recording} /> : null}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
