import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Button, Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import {
  AI_USE_CHECKS,
  SCOPES,
  canApprove,
  type AiUseChecks,
  type ApprovalScope,
} from './taskCardModel';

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
  value: string;
  /** AI가 쓴 과제의 제출. 확인 두 가지를 해야 승인이 열리고 범위는 1회뿐이다 */
  aiUse?: boolean;
  screenshotUri?: string;
  onApprove: (scope: ApprovalScope) => void;
  onDeny: () => void;
}) {
  const { colors } = useTheme();
  const [scope, setScope] = useState<ApprovalScope>('once');
  const [checks, setChecks] = useState<AiUseChecks>({ allowed: false, disclosed: false });
  const rows: [string, string][] = [
    ['무엇을', what],
    ['어디에', where],
    ['어떤 값으로', value],
  ];
  return (
    <Card kind="chat">
      <StatusTag tone="check">승인 필요</StatusTag>
      <View style={{ marginTop: 10, gap: 4 }}>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
            <Text variant="subhead" style={{ color: colors.fg2, width: 88 }}>
              {k}
            </Text>
            <Text variant="subhead" style={{ flex: 1, fontWeight: '600' }}>
              {v}
            </Text>
          </View>
        ))}
      </View>
      {screenshotUri ? (
        <Image
          accessibilityLabel="제출 직전 화면"
          source={{ uri: screenshotUri }}
          style={{ height: 160, borderRadius: 10, marginTop: 10 }}
          resizeMode="cover"
        />
      ) : null}
      {aiUse ? (
        <View style={{ marginTop: 12, gap: 6 }}>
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
                    backgroundColor: on ? colors.accent : colors.fill,
                  }}
                />
                <Text variant="subhead" style={{ flex: 1 }}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          <Text variant="footnote" style={{ color: colors.fg2, marginTop: 12 }}>
            허용 범위
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {SCOPES.map((s) => {
              const on = s.value === scope;
              return (
                <Pressable
                  key={s.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setScope(s.value)}
                  style={{
                    minHeight: TOUCH_MIN,
                    paddingHorizontal: 14,
                    borderRadius: 22,
                    justifyContent: 'center',
                    backgroundColor: on ? colors.accent : colors.fill,
                  }}
                >
                  <Text style={{ color: on ? colors.accentFg : colors.fg, fontWeight: '600' }}>
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Button
          title="승인"
          disabled={!canApprove(aiUse, checks)}
          onPress={() => onApprove(aiUse ? 'once' : scope)}
        />
        <Button variant="secondary" title="취소" onPress={onDeny} />
      </View>
    </Card>
  );
}
