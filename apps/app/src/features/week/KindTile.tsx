import { View } from 'react-native';
import { Icon } from '../../components/icons';
import { useTheme } from '../../theme';
import type { ScheduleKind } from './scheduleKind';
import { KIND_COLORS, KIND_ICON, TILE } from './scheduleTokens';

export interface KindTileProps {
  kind: ScheduleKind;
  done?: boolean;
}

/** 일정 행 왼쪽 36x36 종류 칸(D-520). 화면 낭독에서는 숨기고 행이 종류 글자를 읽는다. */
export function KindTile({ kind, done = false }: KindTileProps) {
  const { scheme, colors } = useTheme();
  const tone = KIND_COLORS[scheme][kind];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: TILE.size,
        height: TILE.size,
        borderRadius: TILE.radius,
        backgroundColor: tone.bg,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon name={KIND_ICON[kind]} size={TILE.icon} color={tone.fg} strokeWidth={TILE.stroke} />
      {done ? (
        <View
          style={{
            position: 'absolute',
            right: TILE.badgeOffset,
            bottom: TILE.badgeOffset,
            width: TILE.badge,
            height: TILE.badge,
            borderRadius: TILE.badge / 2,
            backgroundColor: colors.accent,
            borderWidth: TILE.ring,
            borderColor: colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            name="check"
            size={TILE.badgeIcon}
            color={colors.accentFg}
            strokeWidth={TILE.badgeStroke}
          />
        </View>
      ) : null}
    </View>
  );
}
