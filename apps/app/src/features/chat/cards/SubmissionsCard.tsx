import { View } from 'react-native';
import type { SubmissionItem } from '../../../../../../packages/shared/src/schema/submissions-card';
import { Card, StatusTag } from '../../../components/display';
import { Icon, type IconName } from '../../../components/icons';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import {
  SUBMISSIONS_CARD_HEADER,
  submissionsView,
  type SubmissionRowView,
  type SubmissionStatus,
} from './submissionsModel';

function StatusIcon({ status }: { status: SubmissionStatus }) {
  const { colors } = useTheme();
  const { icon, bg, fg }: { icon: IconName; bg: string; fg: string } =
    status === 'submitted'
      ? { icon: 'check', bg: colors.accentSoft, fg: colors.accentText }
      : status === 'overdue'
        ? { icon: 'x', bg: colors.ddBg, fg: colors.ddFg }
        : { icon: 'alarm-clock', bg: colors.fill, fg: colors.fg2 };
  return (
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon name={icon} size={17} color={fg} strokeWidth={2.2} />
    </View>
  );
}

function SubmissionRow({ row, first }: { row: SubmissionRowView; first: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.sep,
      }}
    >
      <StatusIcon status={row.status} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="chatBodyStrong" style={{ color: colors.fg }}>
          {row.title}
        </Text>
        {row.sub ? (
          <Text variant="footnote" plain style={{ color: colors.fg2 }}>
            {row.sub}
          </Text>
        ) : null}
      </View>
      <View style={{ flexShrink: 0 }}>
        <StatusTag tone={row.badge.tone}>{row.badge.label}</StatusTag>
      </View>
    </View>
  );
}

/**
 * 대화 안 제출 확인 카드(D-497):
 * 윗줄 13 회색 체크 아이콘 + '제출 확인', 항목 줄(최소 높이 56, 왼쪽 34 원형 아이콘 · 제목 17/600 · 아래 14 회색 줄 · 오른쪽 상태 딱지),
 * 마지막 선 위 14 회색 요약('N건 중 M건 제출').
 */
export function SubmissionsCard({ items }: { items: SubmissionItem[] }) {
  const { colors } = useTheme();
  const data = useData();
  const view = submissionsView(items, data.now());
  if (view.rows.length === 0) return null;

  return (
    <Card kind="chat">
      <View
        accessible
        accessibilityRole="header"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}
      >
        <Icon name="check" size={13} color={colors.fg2} strokeWidth={2.2} />
        <Text
          variant="caption"
          style={{ fontSize: 13, fontWeight: '500', lineHeight: 18, color: colors.fg2 }}
        >
          {SUBMISSIONS_CARD_HEADER}
        </Text>
      </View>
      {view.rows.map((row, index) => (
        <SubmissionRow key={row.itemId} row={row} first={index === 0} />
      ))}
      <View
        style={{
          marginTop: 4,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: colors.sep,
        }}
      >
        <Text variant="footnote" style={{ color: colors.fg2 }}>
          {view.summary}
        </Text>
      </View>
    </Card>
  );
}
