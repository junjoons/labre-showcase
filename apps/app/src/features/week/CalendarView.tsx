import { Pressable, View } from 'react-native';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import {
  CALENDAR_TOKENS,
  calendarDotStyle,
  type CalendarCell,
  type CalendarModel,
} from './calendarModel';
import type { ScheduleListRow } from './scheduleModel';
import { ScheduleRow } from './ScheduleSection';
import {
  CALENDAR_VIEW_TOKENS,
  ENDED_TOKENS,
  HEADER_TOKENS,
  SECTION_TOKENS,
  VIEW_SWITCH_TOKENS,
} from './scheduleTokens';

export interface CalendarViewProps {
  model: CalendarModel;
  onSelectDay: (ymd: string) => void;
  onShiftMonth: (delta: -1 | 1) => void;
  onPressToday: () => void;
  onPressRow: (row: ScheduleListRow) => void;
  onPressUndated: () => void;
}

/**
 * 일정 탭 월 달력 화면(12/07 시안, D-526).
 * 위에서 아래: 월 머리 → 요일 머리 → 7열 격자 → 구분선 → 고른 날 묶음 머리 → 고른 날 행(또는 빈 줄) → 마감일 없음 안내 줄.
 */
export function CalendarView({
  model,
  onSelectDay,
  onShiftMonth,
  onPressToday,
  onPressRow,
  onPressUndated,
}: CalendarViewProps) {
  const { scheme, colors } = useTheme();

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < model.cells.length; i += CALENDAR_TOKENS.grid.columns) {
    weeks.push(model.cells.slice(i, i + CALENDAR_TOKENS.grid.columns));
  }

  return (
    <View>
      {/* 월 머리: 년월 19/700 + '오늘' + 이전·다음 달 */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: CALENDAR_VIEW_TOKENS.monthHeaderPadTop,
          paddingLeft: HEADER_TOKENS.padH,
          paddingRight: CALENDAR_VIEW_TOKENS.monthHeaderPadRight,
          paddingBottom: CALENDAR_VIEW_TOKENS.monthHeaderPadBottom,
        }}
      >
        <Text
          variant="bodyStrong"
          plain
          accessibilityRole="header"
          style={{
            flexShrink: 1,
            fontSize: CALENDAR_TOKENS.monthHeader.titleSize,
            fontWeight: CALENDAR_TOKENS.monthHeader.titleWeight,
            lineHeight: CALENDAR_TOKENS.monthHeader.titleLeading,
            color: colors.fg,
          }}
        >
          {model.title}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="오늘로 이동"
            onPress={onPressToday}
            style={({ pressed }) => ({
              minHeight: CALENDAR_TOKENS.monthHeader.navButtonSize,
              paddingHorizontal: CALENDAR_TOKENS.monthHeader.todayButtonPadH,
              borderRadius: VIEW_SWITCH_TOKENS.radius,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.fill : 'transparent',
            })}
          >
            <Text
              variant="sectionLabel"
              style={{
                fontSize: CALENDAR_TOKENS.monthHeader.todayButtonSize,
                fontWeight: CALENDAR_TOKENS.monthHeader.todayButtonWeight,
                color: colors.accentText,
              }}
            >
              오늘
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="이전 달"
            onPress={() => onShiftMonth(-1)}
            style={({ pressed }) => ({
              width: CALENDAR_TOKENS.monthHeader.navButtonSize,
              height: CALENDAR_TOKENS.monthHeader.navButtonSize,
              borderRadius: CALENDAR_TOKENS.monthHeader.navButtonSize / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.fill : 'transparent',
            })}
          >
            <Icon name="chevron-left" size={CALENDAR_VIEW_TOKENS.navIconSize} color={colors.fg2} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="다음 달"
            onPress={() => onShiftMonth(1)}
            style={({ pressed }) => ({
              width: CALENDAR_TOKENS.monthHeader.navButtonSize,
              height: CALENDAR_TOKENS.monthHeader.navButtonSize,
              borderRadius: CALENDAR_TOKENS.monthHeader.navButtonSize / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.fill : 'transparent',
            })}
          >
            <Icon name="chevron-right" size={CALENDAR_VIEW_TOKENS.navIconSize} color={colors.fg2} />
          </Pressable>
        </View>
      </View>

      {/* 요일 머리: 월 화 수 목 금 토 일 */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: CALENDAR_TOKENS.grid.padH,
          paddingVertical: CALENDAR_VIEW_TOKENS.weekdayPadV,
        }}
      >
        {model.weekdays.map((day) => (
          <View key={day} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text
              variant="tag"
              style={{
                fontSize: CALENDAR_TOKENS.weekday.size,
                fontWeight: CALENDAR_TOKENS.weekday.weight,
                lineHeight: CALENDAR_TOKENS.weekday.leading,
                color: colors[CALENDAR_TOKENS.weekday.color],
              }}
            >
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* 월 격자(7열 × 4~6주) */}
      <View style={{ paddingHorizontal: CALENDAR_TOKENS.grid.padH }}>
        {weeks.map((week) => (
          <View key={week[0]?.ymd} style={{ flexDirection: 'row' }}>
            {week.map((cell) => (
              <Pressable
                key={cell.ymd}
                accessibilityRole="button"
                accessibilityLabel={cell.a11yLabel}
                accessibilityState={{ selected: cell.state.isSelected }}
                onPress={() => onSelectDay(cell.ymd)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: CALENDAR_TOKENS.cell.height,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: CALENDAR_VIEW_TOKENS.cellPressRadius,
                  backgroundColor: pressed ? colors.fill : 'transparent',
                })}
              >
                <View style={{ alignItems: 'center', opacity: cell.visual.opacity }}>
                  <View
                    style={{
                      minWidth: CALENDAR_TOKENS.cell.numCircleSize,
                      minHeight: CALENDAR_TOKENS.cell.numCircleSize,
                      borderRadius: CALENDAR_TOKENS.cell.numCircleSize / 2,
                      paddingHorizontal: 2,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: cell.visual.circleBg
                        ? colors[cell.visual.circleBg]
                        : 'transparent',
                    }}
                  >
                    <Text
                      variant="tag"
                      tabular={CALENDAR_TOKENS.cell.numTabular}
                      numberOfLines={1}
                      style={{
                        fontSize: CALENDAR_TOKENS.cell.numSize,
                        fontWeight: cell.visual.numWeight,
                        color: colors[cell.visual.numColor],
                      }}
                    >
                      {cell.day}
                    </Text>
                  </View>

                  <View
                    style={{
                      marginTop: CALENDAR_TOKENS.dot.rowTop,
                      height: CALENDAR_TOKENS.dot.rowHeight,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: CALENDAR_TOKENS.dot.gap,
                    }}
                  >
                    {cell.dots.map((dot) => {
                      const s = calendarDotStyle(dot, scheme);
                      return (
                        <View
                          key={dot.kind}
                          style={{
                            width: CALENDAR_TOKENS.dot.size,
                            height: CALENDAR_TOKENS.dot.size,
                            borderRadius: CALENDAR_TOKENS.dot.size / 2,
                            backgroundColor: s.fillColor ?? 'transparent',
                            borderColor: s.hollow ? colors.fg3 : undefined,
                            borderWidth: s.borderWidth,
                            opacity: s.opacity,
                          }}
                        />
                      );
                    })}
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        ))}
      </View>

      {/* 구분선 */}
      <View
        style={{
          height: CALENDAR_TOKENS.divider.height,
          backgroundColor: colors[CALENDAR_TOKENS.divider.color],
          marginTop: CALENDAR_TOKENS.divider.marginTop,
          marginHorizontal: CALENDAR_TOKENS.divider.marginH,
        }}
      />

      {/* 고른 날 묶음 머리(위 16, 목록 묶음 머리와 같은 모양) */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: SECTION_TOKENS.gap,
          paddingTop: CALENDAR_VIEW_TOKENS.dayHeaderTop,
          paddingHorizontal: SECTION_TOKENS.padH,
          paddingBottom: SECTION_TOKENS.padBottom,
        }}
      >
        <Text
          variant="chatBodyStrong"
          plain
          accessibilityRole="header"
          style={{
            fontSize: SECTION_TOKENS.titleSize,
            fontWeight: SECTION_TOKENS.titleWeight,
            lineHeight: SECTION_TOKENS.titleLeading,
            color: colors.fg,
          }}
        >
          {model.selected.header.title}
        </Text>
        <Text
          variant="meta"
          plain
          style={{
            fontSize: SECTION_TOKENS.subSize,
            lineHeight: SECTION_TOKENS.subLeading,
            color: colors.fg2,
          }}
        >
          {model.selected.header.sub}
        </Text>
      </View>

      {/* 고른 날 행 또는 빈 줄 */}
      {model.selected.rows.length > 0 ? (
        model.selected.rows.map((row, index) => (
          <ScheduleRow
            key={row.key}
            row={row}
            showSeparator={index > 0}
            onPress={() => onPressRow(row)}
          />
        ))
      ) : (
        <Text
          variant="meta"
          style={{
            fontSize: CALENDAR_VIEW_TOKENS.dayEmptySize,
            lineHeight: CALENDAR_VIEW_TOKENS.dayEmptyLeading,
            color: colors.fg3,
            paddingHorizontal: CALENDAR_VIEW_TOKENS.dayEmptyPadH,
            paddingVertical: CALENDAR_VIEW_TOKENS.dayEmptyPadV,
          }}
        >
          {model.selected.empty ?? ''}
        </Text>
      )}

      {/* 마감일 없음 안내 줄(목록 '끝난 것' 줄과 같은 모양, 누르면 목록으로 전환) */}
      {model.undatedNotice ? (
        <View style={{ marginTop: ENDED_TOKENS.marginTop }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={model.undatedNotice.text}
            onPress={onPressUndated}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: ENDED_TOKENS.minHeight,
              paddingHorizontal: ENDED_TOKENS.padH,
              paddingVertical: CALENDAR_VIEW_TOKENS.undatedPadV,
              backgroundColor: pressed ? colors.fill : colors.bg,
            })}
          >
            <Text
              variant="sectionLabel"
              style={{
                flex: 1,
                marginRight: SECTION_TOKENS.gap,
                fontSize: ENDED_TOKENS.labelSize,
                fontWeight: ENDED_TOKENS.labelWeight,
                lineHeight: ENDED_TOKENS.labelLeading,
                color: colors.fg2,
              }}
            >
              {model.undatedNotice.text}
            </Text>
            <Icon name="chevron-right" size={ENDED_TOKENS.chevronSize} color={colors.fg3} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
