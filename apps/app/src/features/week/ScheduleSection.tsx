import { Pressable, View } from 'react-native';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import { KindTile } from './KindTile';
import type {
  ScheduleEnded,
  ScheduleListRow,
  ScheduleSection as ScheduleSectionModel,
} from './scheduleModel';
import type { ScheduleRow as ScheduleRowModel } from './scheduleRow';
import {
  ENDED_TOKENS,
  OVERDUE_TAG_TOKENS,
  ROW_STYLE_TOKENS,
  ROW_TOKENS,
  SCHEDULE_COLORS,
  SECTION_TOKENS,
} from './scheduleTokens';

export interface ScheduleRowProps {
  row: ScheduleRowModel;
  showSeparator?: boolean;
  onPress: () => void;
}

/**
 * 확정 일정 목록의 행 1개(D-523). 흰 바탕(bg) 위에 카드·테두리 없이 그린다.
 * macOS 대소문자 구분 없는 파일 시스템에서 `scheduleRow.ts`(D-521)와 `./ScheduleRow` 경로가
 * 겹치지 않도록 ScheduleSection 모듈에서 함께 내보낸다.
 */
export function ScheduleRow({ row, showSeparator = false, onPress }: ScheduleRowProps) {
  const { scheme, colors } = useTheme();
  const scheduleColors = SCHEDULE_COLORS[scheme];
  const { subParts, right } = row;

  const titleColor = row.past || row.done ? colors.fg3 : colors.fg;
  const tailColor =
    subParts.tailTone === 'chgFg'
      ? colors.chgFg
      : subParts.tailTone === 'chkFg'
        ? colors.chkFg
        : colors.fg3;

  const l1Color =
    right.tone === 'urgent' ? scheduleColors.ddFg : right.tone === 'muted' ? colors.fg3 : colors.fg;
  const l1Weight =
    right.tone === 'muted' ? ROW_STYLE_TOKENS.l1MutedWeight : ROW_STYLE_TOKENS.l1Weight;

  const l2Color =
    right.tone === 'urgent'
      ? scheduleColors.ddFg
      : right.tone === 'done'
        ? scheduleColors.accentText
        : colors.fg3;
  const l2Weight =
    right.tone === 'done' ? ROW_STYLE_TOKENS.l2DoneWeight : ROW_STYLE_TOKENS.l2Weight;

  return (
    <View>
      {showSeparator ? (
        <View
          style={{
            height: ROW_STYLE_TOKENS.sepHeight,
            marginLeft: ROW_TOKENS.sepLeft,
            backgroundColor: colors.sep,
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={row.a11yLabel}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: ROW_TOKENS.minHeight,
          paddingVertical: ROW_TOKENS.padV,
          paddingHorizontal: ROW_TOKENS.padH,
          gap: ROW_TOKENS.gap,
          backgroundColor: pressed ? colors.fill : colors.bg,
        })}
      >
        <View style={row.past ? { opacity: ROW_STYLE_TOKENS.pastTileOpacity } : undefined}>
          <KindTile kind={row.kind} done={row.done} />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            variant="chatBodyStrong"
            numberOfLines={ROW_STYLE_TOKENS.titleMaxLines}
            ellipsizeMode="tail"
            style={{
              fontSize: ROW_TOKENS.titleSize,
              fontWeight: ROW_TOKENS.titleWeight,
              lineHeight: ROW_TOKENS.titleLeading,
              color: titleColor,
            }}
          >
            {row.title}
          </Text>

          <Text
            variant="footnote"
            numberOfLines={ROW_STYLE_TOKENS.subMaxLines}
            ellipsizeMode="tail"
            style={{
              marginTop: ROW_STYLE_TOKENS.subTop,
              fontSize: ROW_TOKENS.subSize,
              fontWeight: ROW_STYLE_TOKENS.subWeight,
              lineHeight: ROW_TOKENS.subLeading,
              color: colors.fg2,
            }}
          >
            <Text
              variant="footnote"
              style={{
                fontSize: ROW_TOKENS.subSize,
                fontWeight: ROW_STYLE_TOKENS.kindWordWeight,
                lineHeight: ROW_TOKENS.subLeading,
                color: colors.fg,
              }}
            >
              {subParts.kindWord}
            </Text>
            {subParts.course ? (
              <>
                {' · '}
                <Text
                  variant="footnote"
                  style={{
                    fontSize: ROW_TOKENS.subSize,
                    fontWeight: ROW_STYLE_TOKENS.subWeight,
                    lineHeight: ROW_TOKENS.subLeading,
                    color: colors.fg2,
                  }}
                >
                  {subParts.course}
                </Text>
              </>
            ) : null}
            {subParts.tail ? (
              <>
                {' · '}
                <Text
                  variant="footnote"
                  style={{
                    fontSize: ROW_TOKENS.subSize,
                    fontWeight: ROW_STYLE_TOKENS.subWeight,
                    lineHeight: ROW_TOKENS.subLeading,
                    color: tailColor,
                  }}
                >
                  {subParts.tail}
                </Text>
              </>
            ) : null}
          </Text>
        </View>

        <View
          style={{
            minWidth: ROW_TOKENS.rightMinW,
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: ROW_TOKENS.rightGap,
            flexShrink: 0,
          }}
        >
          <Text
            variant="sectionLabel"
            tabular
            numberOfLines={1}
            style={{
              fontSize: ROW_TOKENS.l1Size,
              fontWeight: l1Weight,
              lineHeight: ROW_TOKENS.l1Leading,
              color: l1Color,
              textAlign: 'right',
            }}
          >
            {right.l1}
          </Text>

          {right.tag ? (
            <View
              style={{
                height: OVERDUE_TAG_TOKENS.height,
                paddingHorizontal: OVERDUE_TAG_TOKENS.padH,
                borderRadius: OVERDUE_TAG_TOKENS.radius,
                backgroundColor: scheduleColors.overdue,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                variant="tag"
                numberOfLines={1}
                style={{
                  fontSize: OVERDUE_TAG_TOKENS.fontSize,
                  fontWeight: OVERDUE_TAG_TOKENS.fontWeight,
                  color: OVERDUE_TAG_TOKENS.fg,
                }}
              >
                {right.tag}
              </Text>
            </View>
          ) : right.l2 ? (
            <Text
              variant="footnote"
              plain
              numberOfLines={1}
              style={{
                fontSize: ROW_TOKENS.l2Size,
                fontWeight: l2Weight,
                lineHeight: ROW_TOKENS.l2Leading,
                color: l2Color,
                textAlign: 'right',
              }}
            >
              {right.l2}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

export interface ScheduleSectionProps {
  section: ScheduleSectionModel;
  onPressRow: (row: ScheduleListRow) => void;
}

/** 묶음 머리와 소속 행들(D-523). 비어 있는 묶음은 머리도 그리지 않는다. */
export function ScheduleSection({ section, onPressRow }: ScheduleSectionProps) {
  const { scheme, colors } = useTheme();
  const scheduleColors = SCHEDULE_COLORS[scheme];

  if (section.rows.length === 0) return null;

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: SECTION_TOKENS.gap,
          paddingTop: SECTION_TOKENS.padTop,
          paddingHorizontal: SECTION_TOKENS.padH,
          paddingBottom: SECTION_TOKENS.padBottom,
        }}
      >
        <Text
          variant="chatBodyStrong"
          accessibilityRole="header"
          style={{
            fontSize: SECTION_TOKENS.titleSize,
            fontWeight: SECTION_TOKENS.titleWeight,
            lineHeight: SECTION_TOKENS.titleLeading,
            color: section.tone === 'warn' ? scheduleColors.overdue : colors.fg,
          }}
        >
          {section.title}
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
          {section.sub}
        </Text>
      </View>

      {section.rows.map((row, index) => (
        <ScheduleRow
          key={row.key}
          row={row}
          showSeparator={index > 0}
          onPress={() => onPressRow(row)}
        />
      ))}

      {section.moreLabel ? (
        <Text
          variant="footnote"
          style={{
            fontSize: ROW_TOKENS.subSize,
            lineHeight: ROW_TOKENS.subLeading,
            color: colors.fg3,
            paddingHorizontal: SECTION_TOKENS.padH,
            paddingTop: SECTION_TOKENS.padBottom,
          }}
        >
          {section.moreLabel}
        </Text>
      ) : null}
    </View>
  );
}

export interface EndedSectionProps {
  ended: ScheduleEnded;
  expanded: boolean;
  onToggle: () => void;
  onPressRow: (row: ScheduleListRow) => void;
}

/** 맨 아래 접힌 '끝난 것' 한 줄 버튼과 펼친 행 목록(D-523). */
export function EndedSection({ ended, expanded, onToggle, onPressRow }: EndedSectionProps) {
  const { colors } = useTheme();

  if (ended.count === 0) return null;

  return (
    <View style={{ marginTop: ENDED_TOKENS.marginTop }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ended.label}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: ENDED_TOKENS.minHeight,
          paddingHorizontal: ENDED_TOKENS.padH,
          backgroundColor: pressed ? colors.fill : colors.bg,
        })}
      >
        <Text
          variant="sectionLabel"
          style={{
            fontSize: ENDED_TOKENS.labelSize,
            fontWeight: ENDED_TOKENS.labelWeight,
            lineHeight: ENDED_TOKENS.labelLeading,
            color: colors.fg2,
          }}
        >
          {ended.label}
        </Text>
        <View
          style={{
            transform: [
              {
                rotate: expanded ? ENDED_TOKENS.chevronOpenDeg : ENDED_TOKENS.chevronClosedDeg,
              },
            ],
          }}
        >
          <Icon name="chevron-right" size={ENDED_TOKENS.chevronSize} color={colors.fg3} />
        </View>
      </Pressable>

      {expanded
        ? ended.rows.map((row, index) => (
            <ScheduleRow
              key={row.key}
              row={row}
              showSeparator={index > 0}
              onPress={() => onPressRow(row)}
            />
          ))
        : null}
    </View>
  );
}
