import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { StatusTag } from '../../components/display';
import { Icon } from '../../components/icons';
import { SPACE, Text, useTheme } from '../../theme';
import type { SubTone } from './accountStatus';
import { BiometricIcon, useInGroupCard } from './parts';
import {
  PARTS_METRICS,
  reenableActionLabel,
  rowAccessibility,
  rowAccessibilityValue,
  rowRightSlot,
  type AccountRowRight,
} from './partsModel';

export interface AccountRowProps {
  icon: ReactNode;
  title: string;
  sub?: string;
  subTone?: SubTone;
  right?: AccountRowRight;
  chevron?: boolean;
  onPress?: () => void;
  /** 묶음 카드 안이면 좌우 14·구분선 62. GroupCard 안에서는 자동으로 true가 된다. */
  inCard?: boolean;
  /** 줄 아래 1px sep 구분선 표시 여부(기본 true). */
  divider?: boolean;
}

/**
 * 연결된 계정 목록 줄.
 * 오른쪽 열 규칙: 모든 줄의 맨 오른쪽에 너비 18의 쉐브론 자리를 두고
 * 딱지·다시 켜기 단추·+·텍스트는 그 바로 왼쪽에서 오른쪽 맞춤·세로 가운데 정렬된다.
 */
export function AccountRow({
  icon,
  title,
  sub,
  subTone = 'secondary',
  right,
  chevron = false,
  onPress,
  inCard: inCardProp,
  divider = true,
}: AccountRowProps) {
  const { colors } = useTheme();
  const inGroupCard = useInGroupCard();
  const inCard = inCardProp ?? inGroupCard;
  const slot = rowRightSlot(right);

  const padX = inCard ? PARTS_METRICS.cardRowX : PARTS_METRICS.screenX;
  const sepInset = inCard ? PARTS_METRICS.cardRowSepInset : PARTS_METRICS.rowSepInset;

  const subColor =
    subTone === 'changed' ? colors.chgFg : subTone === 'check' ? colors.chkFg : colors.fg2;
  const subWeight = subTone === 'secondary' ? '400' : '600';

  const tagText =
    right?.kind === 'tag' ? right.text : right?.kind === 'text' ? right.text : undefined;
  const valueText = rowAccessibilityValue({ tagText, sub });
  const combinedLabel = rowAccessibility({ title, tagText, sub });

  const leadingAndText = (
    <>
      <View
        style={{ marginRight: PARTS_METRICS.rowIconGap, flexShrink: 0 }}
        accessibilityElementsHidden
      >
        {icon}
      </View>
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
        <Text variant="chatBodyStrong" style={{ lineHeight: 22, color: colors.fg }}>
          {title}
        </Text>
        {sub ? (
          <Text
            variant="footnote"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ lineHeight: 19, color: subColor, fontWeight: subWeight }}
          >
            {sub}
          </Text>
        ) : null}
      </View>
    </>
  );

  const chevronSlot = (
    <View
      accessibilityElementsHidden
      style={{
        width: slot.chevronSlotWidth,
        alignItems: 'flex-end',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {chevron ? (
        <Icon name="chevron-right" size={PARTS_METRICS.chevronIconSize} color={colors.fg3} />
      ) : null}
    </View>
  );

  const dividerLine = divider ? (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: sepInset,
        right: 0,
        height: 1,
        backgroundColor: colors.sep,
      }}
    />
  ) : null;

  // 오른쪽 '다시 켜기' 단추는 별도 접근성 요소여야 하므로 줄 본문 Pressable 밖에 형제로 둔다.
  if (right?.kind === 'action') {
    return (
      <View
        style={{
          minHeight: PARTS_METRICS.rowMinHeight,
          paddingHorizontal: padX,
          paddingVertical: SPACE.m,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Pressable
          accessible
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={onPress ? title : combinedLabel}
          accessibilityValue={onPress && valueText ? { text: valueText } : undefined}
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => ({
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            opacity: pressed && onPress ? PARTS_METRICS.pressOpacity : 1,
          })}
        >
          {leadingAndText}
        </Pressable>
        <View
          style={{
            marginLeft: SPACE.m,
            flexShrink: 0,
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={reenableActionLabel(title)}
            onPress={right.onPress}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            style={({ pressed }) => ({
              minHeight: slot.minHeight ?? PARTS_METRICS.actionHeight,
              borderRadius: PARTS_METRICS.capsuleRadius,
              backgroundColor: colors.fill,
              paddingHorizontal: PARTS_METRICS.actionPadX,
              paddingVertical: 4,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: PARTS_METRICS.actionIconGap,
              opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
            })}
          >
            {right.biometric ? (
              <BiometricIcon
                kind={right.biometric}
                size={PARTS_METRICS.actionIconSize}
                color={colors.fg}
              />
            ) : null}
            <Text
              variant="tag"
              style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: colors.fg }}
            >
              {right.label}
            </Text>
          </Pressable>
        </View>
        {onPress ? (
          <Pressable
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={onPress}
            style={({ pressed }) => ({
              opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
            })}
          >
            {chevronSlot}
          </Pressable>
        ) : (
          chevronSlot
        )}
        {dividerLine}
      </View>
    );
  }

  let rightNode: ReactNode = null;
  if (right?.kind === 'tag') {
    rightNode = <StatusTag tone={right.tone}>{right.text}</StatusTag>;
  } else if (right?.kind === 'add') {
    rightNode = (
      <View
        accessibilityElementsHidden
        style={{
          width: PARTS_METRICS.addCircleSize,
          height: PARTS_METRICS.addCircleSize,
          borderRadius: PARTS_METRICS.addCircleSize / 2,
          backgroundColor: colors.fill,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="plus" size={PARTS_METRICS.addIconSize} color={colors.fg} />
      </View>
    );
  } else if (right?.kind === 'text') {
    rightNode = (
      <Text variant="meta" style={{ color: colors.fg2 }}>
        {right.text}
      </Text>
    );
  }

  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? title : combinedLabel}
      accessibilityValue={onPress && valueText ? { text: valueText } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: PARTS_METRICS.rowMinHeight,
        paddingHorizontal: padX,
        paddingVertical: SPACE.m,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed && onPress ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      {leadingAndText}
      {rightNode ? (
        <View
          style={{
            marginLeft: SPACE.m,
            flexShrink: 0,
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          {rightNode}
        </View>
      ) : null}
      {chevronSlot}
      {dividerLine}
    </Pressable>
  );
}
