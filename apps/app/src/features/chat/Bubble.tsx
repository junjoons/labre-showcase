import { View } from 'react-native';
import { Text, useTheme } from '../../theme';

export function Bubble({
  from,
  text,
  time,
}: {
  from: 'me' | 'labre';
  text: string;
  time?: string;
}) {
  const { colors } = useTheme();
  const mine = from === 'me';
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }}>
      <View
        style={{
          maxWidth: '82%',
          borderRadius: 18,
          paddingVertical: 9,
          paddingHorizontal: 13,
          backgroundColor: mine ? colors.bubbleOut : colors.bubbleIn,
        }}
      >
        <Text style={{ color: mine ? colors.bubbleOutFg : colors.fg }}>{text}</Text>
      </View>
      {time ? (
        <Text size={11} style={{ color: colors.fg3 }}>
          {time}
        </Text>
      ) : null}
    </View>
  );
}

export function DateDivider({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <Text size={12} style={{ color: colors.fg3, textAlign: 'center', marginVertical: 6 }}>
      {label}
    </Text>
  );
}

export function SystemChip({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'center',
        borderRadius: 12,
        paddingVertical: 4,
        paddingHorizontal: 10,
        backgroundColor: colors.fill,
      }}
    >
      <Text size={12} style={{ color: colors.fg2 }}>
        {label}
      </Text>
    </View>
  );
}
