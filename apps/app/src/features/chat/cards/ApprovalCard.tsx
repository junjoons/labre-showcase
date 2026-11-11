import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import {
  AI_USE_CHECKS,
  approvalScope,
  canApprove,
  type AiUseChecks,
  type ApprovalScope,
} from './taskCardModel';

/** 취소(회색)·승인(초록) 캡슐. 높이 50 */
function Capsule({
  title,
  primary,
  disabled,
  onPress,
}: {
  title: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 50,
        borderRadius: 25,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : colors.fill,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text variant="headline" style={{ color: primary ? colors.accentFg : colors.fg }}>
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * 승인 카드(v3). 불투명 + 그림자 0 12 32, 모서리 28, 유리 아님. 허용 범위 고르기 없음:
 * 일반 승인은 '항상', AI가 쓴 과제의 제출은 확인 두 개를 해야 열리고 1회뿐(규칙 4·Q-23).
 * 문구는 데이터의 what·where·value만 쓰고 동사를 지어내지 않는다. 빈 값의 줄은 그리지 않는다.
 */
export function ApprovalCard({
  what,
  where,
  value,
  aiUse = false,
  screenshotUri,
  onApprove,
  onDeny,
}: {
  what: string;
  where: string;
  value?: string;
  /** AI가 쓴 과제의 제출. 확인 두 가지를 해야 승인이 열린다(범위는 모든 승인과 같이 1회) */
  aiUse?: boolean;
  screenshotUri?: string;
  onApprove: (scope: ApprovalScope) => void;
  onDeny: () => void;
}) {
  const { colors } = useTheme();
  const [checks, setChecks] = useState<AiUseChecks>({ allowed: false, disclosed: false });
  const rows = (
    [
      ['무엇을', what],
      ['어디에', where],
      ['어떤 값으로', value ?? ''],
    ] as const
  ).filter(([, v]) => v.trim() !== '');
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 28,
        padding: 18,
        gap: 12,
        shadowColor: '#000',
        shadowOpacity: 0.16,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 12 },
        borderWidth: 1,
        borderColor: colors.sep,
      }}
    >
      <Text variant="title2" accessibilityRole="header">
        승인할까요?
      </Text>
      <View style={{ gap: 6 }}>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 }}>
            <Text variant="subhead" style={{ color: colors.fg2, minWidth: 88 }}>
              {k}
            </Text>
            <Text variant="subhead" style={{ flexShrink: 1, flexGrow: 1, fontWeight: '600' }}>
              {v}
            </Text>
          </View>
        ))}
      </View>
      {screenshotUri ? (
        <Image
          accessibilityLabel="제출 직전 화면"
          source={{ uri: screenshotUri }}
          style={{ height: 160, borderRadius: 14 }}
          resizeMode="cover"
        />
      ) : null}
      {aiUse ? (
        <View style={{ gap: 4 }}>
          <Text variant="subhead" style={{ fontWeight: '600' }}>
            AI가 쓴 과제예요. 제출 전에 확인해 주세요.
          </Text>
          {AI_USE_CHECKS.map((c) => {
            const on = checks[c.key];
            return (
              <Pressable
                key={c.key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => setChecks({ ...checks, [c.key]: !on })}
                style={{
                  minHeight: TOUCH_MIN,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    borderWidth: on ? 0 : 1.5,
                    borderColor: colors.fg3,
                    backgroundColor: on ? colors.accent : 'transparent',
                  }}
                />
                <Text variant="subhead" style={{ flex: 1 }}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Capsule title="취소" onPress={onDeny} />
        <Capsule
          title="승인"
          primary
          disabled={!canApprove(aiUse, checks)}
          onPress={() => onApprove(approvalScope())}
        />
      </View>
    </View>
  );
}
