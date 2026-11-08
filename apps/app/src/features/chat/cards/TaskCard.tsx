import { View } from 'react-native';
import { Button, Card, StatusTag } from '../../../components/display';
import { Text, useTheme } from '../../../theme';
import type { TaskStep } from './taskCardModel';
import { Icon } from '../../../components/icons';

const MARK = { active: '●', todo: '○' } as const;

export function TaskCard({
  title,
  steps,
  onStop,
}: {
  title: string;
  steps: TaskStep[];
  onStop: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card kind="chat">
      <StatusTag tone="fill">작업 진행</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {title}
      </Text>
      <View style={{ marginTop: 8, gap: 6 }} accessibilityLabel="작업 단계">
        {steps.map((s, i) => (
          <View key={`${i}-${s.label}`} style={{ flexDirection: 'row', gap: 8 }}>
            {s.state === 'done' ? (
              <View style={{ width: 18, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="check" size={16} color={colors.accentText} />
              </View>
            ) : (
              <Text
                variant="subhead"
                style={{ color: s.state === 'todo' ? colors.fg2 : colors.accentText }}
              >
                {MARK[s.state]}
              </Text>
            )}
            <Text
              variant="subhead"
              style={{
                color: s.state === 'todo' ? colors.fg2 : colors.fg,
                fontWeight: s.state === 'active' ? '700' : '400',
              }}
            >
              {s.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 12 }}>
        <Button variant="secondary" title="중지" onPress={onStop} />
      </View>
    </Card>
  );
}
