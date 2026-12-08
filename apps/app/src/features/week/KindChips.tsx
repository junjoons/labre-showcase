import { Pressable, ScrollView } from 'react-native';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import type { ScheduleFilter } from './scheduleModel';
import { CHIP_TOKENS, KIND_COLORS, KIND_ICON, SCHEDULE_COLORS } from './scheduleTokens';

export interface KindChipItem {
  readonly key: ScheduleFilter;
  readonly label: string;
}

/** 거르기 칩 5개 순서(D-523): 전체·과제·토론·일정·알림. */
export const KIND_CHIP_ITEMS: readonly KindChipItem[] = [
  { key: 'all', label: '전체' },
  { key: 'assignment', label: '과제' },
  { key: 'discussion', label: '토론' },
  { key: 'event', label: '일정' },
  { key: 'reminder', label: '알림' },
];

export interface KindChipsProps {
  value: ScheduleFilter;
  onChange: (next: ScheduleFilter) => void;
}

/** 일정 종류 거르기 칩 5개 가로 줄(D-523). 가로로 넘치면 가로 스크롤. */
export function KindChips({ value, onChange }: KindChipsProps) {
  const { scheme, colors } = useTheme();
  const scheduleColors = SCHEDULE_COLORS[scheme];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        paddingTop: CHIP_TOKENS.padTop,
        paddingHorizontal: CHIP_TOKENS.padH,
        paddingBottom: CHIP_TOKENS.padBottom,
        gap: CHIP_TOKENS.gap,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      {KIND_CHIP_ITEMS.map((chip) => {
        const selected = value === chip.key;
        const isAll = chip.key === 'all';
        const bg = selected ? scheduleColors.chipSelectedBg : colors.fill;
        const fg = selected ? scheduleColors.chipSelectedFg : colors.fg;
        const iconColor = isAll
          ? fg
          : selected
            ? scheduleColors.chipSelectedFg
            : KIND_COLORS[scheme][chip.key].fg;

        return (
          <Pressable
            key={chip.key}
            accessibilityRole="button"
            accessibilityLabel={chip.label}
            accessibilityState={{ selected }}
            hitSlop={{
              top: CHIP_TOKENS.hitSlopV,
              bottom: CHIP_TOKENS.hitSlopV,
              left: CHIP_TOKENS.hitSlopH,
              right: CHIP_TOKENS.hitSlopH,
            }}
            onPress={() => onChange(chip.key)}
            style={{
              height: CHIP_TOKENS.height,
              borderRadius: CHIP_TOKENS.radius,
              backgroundColor: bg,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              ...(isAll
                ? { paddingHorizontal: CHIP_TOKENS.allPadH }
                : {
                    paddingLeft: CHIP_TOKENS.padLeft,
                    paddingRight: CHIP_TOKENS.padRight,
                    gap: CHIP_TOKENS.iconGap,
                  }),
            }}
          >
            {isAll ? null : (
              <Icon
                name={KIND_ICON[chip.key]}
                size={CHIP_TOKENS.iconSize}
                strokeWidth={CHIP_TOKENS.iconStroke}
                color={iconColor}
              />
            )}
            <Text
              variant="tag"
              style={{
                fontSize: CHIP_TOKENS.fontSize,
                fontWeight: CHIP_TOKENS.fontWeight,
                color: fg,
              }}
            >
              {chip.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
