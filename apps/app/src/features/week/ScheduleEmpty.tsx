import { View } from 'react-native';
import { Button } from '../../components/display';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import type { ScheduleEmpty as ScheduleEmptyModel } from './scheduleModel';
import { EMPTY_TOKENS } from './scheduleTokens';

export interface ScheduleEmptyProps {
  empty: ScheduleEmptyModel;
  onShowAll: () => void;
}

/** 확정 일정 빈 화면(D-523). 첫 읽기 중에는 호출 측이 그리지 않는다. */
export function ScheduleEmpty({ empty, onShowAll }: ScheduleEmptyProps) {
  const { colors } = useTheme();

  if (!empty.show) return null;

  return (
    <View
      style={{
        alignItems: 'center',
        paddingTop: EMPTY_TOKENS.padTop,
        paddingHorizontal: EMPTY_TOKENS.padH,
        paddingBottom: EMPTY_TOKENS.padBottom,
      }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: EMPTY_TOKENS.iconBox,
          height: EMPTY_TOKENS.iconBox,
          borderRadius: EMPTY_TOKENS.iconRadius,
          backgroundColor: colors.fill,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon
          name="check"
          size={EMPTY_TOKENS.iconSize}
          strokeWidth={EMPTY_TOKENS.iconStroke}
          color={colors.fg3}
        />
      </View>

      <Text
        variant="bodyStrong"
        style={{
          marginTop: EMPTY_TOKENS.titleTop,
          fontSize: EMPTY_TOKENS.titleSize,
          fontWeight: EMPTY_TOKENS.titleWeight,
          lineHeight: EMPTY_TOKENS.titleLeading,
          color: colors.fg,
          textAlign: 'center',
        }}
      >
        {empty.title}
      </Text>

      {empty.body ? (
        <Text
          variant="meta"
          style={{
            marginTop: EMPTY_TOKENS.bodyTop,
            fontSize: EMPTY_TOKENS.bodySize,
            lineHeight: EMPTY_TOKENS.bodyLeading,
            color: colors.fg2,
            maxWidth: EMPTY_TOKENS.bodyMaxW,
            textAlign: 'center',
          }}
        >
          {empty.body}
        </Text>
      ) : null}

      {empty.showAllButton ? (
        <Button
          variant="secondary"
          layout="inline"
          title="전체 보기"
          onPress={onShowAll}
          style={{
            marginTop: EMPTY_TOKENS.buttonTop,
            minHeight: EMPTY_TOKENS.buttonHeight,
            borderRadius: EMPTY_TOKENS.buttonHeight / 2,
            paddingHorizontal: EMPTY_TOKENS.buttonPadH,
            alignSelf: 'center',
          }}
          textStyle={{
            fontSize: EMPTY_TOKENS.buttonTextSize,
            fontWeight: EMPTY_TOKENS.buttonTextWeight,
            textAlign: 'center',
          }}
        />
      ) : null}
    </View>
  );
}
