import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Button, Card, StatusTag, TOUCH_MIN } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import { SCOPES, type ApprovalScope } from './taskCardModel';

export function ApprovalCard({
  what,
  where,
  value,
  screenshotUri,
  onApprove,
  onDeny,
}: {
  what: string;
  where: string;
  value: string;
  screenshotUri?: string;
  onApprove: (scope: ApprovalScope) => void;
  onDeny: () => void;
}) {
  const { colors } = useTheme();
  const [scope, setScope] = useState<ApprovalScope>('once');
  const rows: [string, string][] = [
    ['무엇을', what],
    ['어디에', where],
    ['어떤 값으로', value],
  ];
  return (
    <Card>
      <StatusTag tone="check">승인 필요</StatusTag>
      <View style={{ marginTop: 10, gap: 4 }}>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
            <Text size={13} style={{ color: colors.fg2, width: 72 }}>
              {k}
            </Text>
            <Text size={13} style={{ flex: 1, fontWeight: '600' }}>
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
      <Text size={12} style={{ color: colors.fg2, marginTop: 12 }}>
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
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Button title="승인" onPress={() => onApprove(scope)} />
        <Button variant="secondary" title="취소" onPress={onDeny} />
      </View>
    </Card>
  );
}
