import { Pressable, View } from 'react-native';
import { Card } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { Text, useTheme } from '../../../theme';
import { safeHref } from '../markdown';
import { openLink } from '../openLink';
import { sectionChipColors, sectionChipIcon, sectionChipLabel } from '../sectionChipModel';
import {
  deadlineListView,
  type DeadlineListGroup,
  type DeadlineListRow,
  type DeadlineListSection,
} from './deadlineListModel';

function SectionHeader({ group, first }: { group: DeadlineListGroup; first: boolean }) {
  const { colors } = useTheme();
  if (!group.key || !group.label) return null;
  const c = sectionChipColors(group.key, colors);
  const text = sectionChipLabel(group.label, group.count);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={text.a11y}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: first ? 8 : 12,
        marginBottom: 4,
      }}
    >
      <Icon name={sectionChipIcon(group.key)} size={15} color={c.icon} strokeWidth={2} />
      <Text variant="sectionLabel" style={{ color: c.fg, flexShrink: 1 }}>
        {group.label}
        {text.count ? (
          <Text
            variant="sectionLabel"
            style={{ color: group.key === 'overdue' ? c.fg : colors.fg2, fontWeight: '400' }}
          >
            {text.count}
          </Text>
        ) : null}
      </Text>
    </View>
  );
}

/** 상태 표시: 지났어요 = 진한 빨강 바탕 흰 글자, 오늘 = D-day 주황 칩, 내일·그 밖 = 중립 칩 */
function StatusBadge({ status }: { status: NonNullable<DeadlineListRow['status']> }) {
  const { colors, scheme } = useTheme();
  const { bg, fg } =
    status.kind === 'od'
      ? { bg: scheme === 'dark' ? '#E5484D' : '#C62828', fg: '#FFFFFF' }
      : status.kind === 'today'
        ? { bg: colors.ddBg, fg: colors.ddFg }
        : { bg: colors.fill, fg: colors.fg2 };
  return (
    <View
      style={{
        minHeight: 24,
        paddingHorizontal: 9,
        borderRadius: 7,
        justifyContent: 'center',
        backgroundColor: bg,
      }}
    >
      <Text variant="tag" style={{ color: fg }}>
        {status.label}
      </Text>
    </View>
  );
}

function ItemRow({ row, first }: { row: DeadlineListRow; first: boolean }) {
  const { colors } = useTheme();
  const href = row.url ? safeHref(row.url) : null;
  const rowStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: first ? 0 : 1,
    borderTopColor: colors.sep,
  };
  const body = (
    <>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="chatBodyStrong" style={{ color: colors.fg, lineHeight: 22 }}>
          {row.title}
        </Text>
        {row.sub ? (
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            {row.sub}
          </Text>
        ) : null}
      </View>
      {row.time || row.status ? (
        <View style={{ minWidth: 84, flexShrink: 0, alignItems: 'flex-end', gap: 4 }}>
          {row.time ? (
            <Text variant="footnote" tabular numberOfLines={1} style={{ color: colors.fg2 }}>
              {row.time}
            </Text>
          ) : null}
          {row.status ? <StatusBadge status={row.status} /> : null}
        </View>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Pressable
        accessibilityRole="link"
        onPress={() => openLink(href)}
        style={({ pressed }) => [rowStyle, pressed ? { opacity: 0.6 } : null]}
      >
        {body}
      </Pressable>
    );
  }
  return <View style={rowStyle}>{body}</View>;
}

/**
 * 대화 안 마감 목록 카드(D-491, D-498): 머리줄(달력 아이콘 + 건수) + 줄(제목 17/600, 보조 14, 오른쪽 시각 + 상태 표시).
 * 마감일 기준은 구역 머리 없이 한 목록, 과목별·종류별은 구역 머리를 둔다.
 */
export function DeadlineListCard({
  sections,
  footer,
  period,
}: {
  sections: DeadlineListSection[];
  footer: string[];
  period: string | null;
}) {
  const { colors } = useTheme();
  const view = deadlineListView({ sections, footer }, period);

  return (
    <Card kind="chat">
      <View
        accessible
        accessibilityRole="header"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}
      >
        <Icon name="calendar" size={15} color={colors.fg2} strokeWidth={2} />
        <Text variant="sectionLabel" style={{ color: colors.fg2, flexShrink: 1 }}>
          {view.headerText}
        </Text>
      </View>
      {view.groups.map((group, gi) => (
        <View key={gi}>
          <SectionHeader group={group} first={gi === 0} />
          {group.rows.map((row, ri) => (
            <ItemRow key={ri} row={row} first={ri === 0} />
          ))}
        </View>
      ))}
      {footer.length > 0 ? (
        <View
          style={{
            marginTop: 8,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: colors.sep,
            gap: 4,
          }}
        >
          {footer.map((line, i) => (
            <Text key={i} variant="footnote" style={{ color: colors.fg2 }}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
