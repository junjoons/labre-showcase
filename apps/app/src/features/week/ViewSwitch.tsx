import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Glass } from '../../components/glass';
import { useTheme } from '../../theme';
import { viewSwitchTabs, type ScheduleViewMode } from './calendarModel';
import { VIEW_SWITCH_TOKENS } from './scheduleTokens';

const SWITCH_ICON_PATHS: Record<'list' | 'calendar-days', readonly string[]> = {
  list: ['M3 12h.01', 'M3 18h.01', 'M3 6h.01', 'M8 12h13', 'M8 18h13', 'M8 6h13'],
  'calendar-days': [
    'M8 2v4',
    'M16 2v4',
    'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M3 10h18',
    'M8 14h.01',
    'M12 14h.01',
    'M16 14h.01',
    'M8 18h.01',
    'M12 18h.01',
    'M16 18h.01',
  ],
};

function SwitchIcon({ name, color }: { name: 'list' | 'calendar-days'; color: string }) {
  return (
    <Svg
      width={VIEW_SWITCH_TOKENS.iconSize}
      height={VIEW_SWITCH_TOKENS.iconSize}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityElementsHidden
    >
      {SWITCH_ICON_PATHS[name].map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={VIEW_SWITCH_TOKENS.iconStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

export interface ViewSwitchProps {
  value: ScheduleViewMode;
  onChange: (next: ScheduleViewMode) => void;
}

/**
 * 일정 탭 [목록|달력] 유리 전환 캡슐(12/07 시안, D-526).
 * 바깥 캡슐 면만 기존 Glass를 쓰고(유리 위에 유리 없음), 선택된 쪽은 불투명 fg 면 + bg 아이콘, 안 선택은 fg2 아이콘이다.
 */
export function ViewSwitch({ value, onChange }: ViewSwitchProps) {
  const { colors } = useTheme();
  const tabs = viewSwitchTabs(value);

  return (
    <Glass
      interactive
      style={{
        height: VIEW_SWITCH_TOKENS.height,
        borderRadius: VIEW_SWITCH_TOKENS.radius,
        padding: VIEW_SWITCH_TOKENS.padding,
        justifyContent: 'center',
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            accessibilityRole={tab.accessibilityRole}
            accessibilityLabel={tab.accessibilityLabel}
            accessibilityState={tab.accessibilityState}
            hitSlop={{
              top: VIEW_SWITCH_TOKENS.hitSlopV,
              bottom: VIEW_SWITCH_TOKENS.hitSlopV,
            }}
            onPress={() => onChange(tab.key)}
            style={{
              width: VIEW_SWITCH_TOKENS.buttonWidth,
              height: VIEW_SWITCH_TOKENS.buttonHeight,
              borderRadius: VIEW_SWITCH_TOKENS.buttonRadius,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: tab.bgToken === 'fg' ? colors.fg : 'transparent',
            }}
          >
            <SwitchIcon
              name={tab.icon}
              color={tab.iconColorToken === 'bg' ? colors.bg : colors.fg2}
            />
          </Pressable>
        ))}
      </View>
    </Glass>
  );
}
