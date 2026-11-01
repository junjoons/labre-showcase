import { View } from 'react-native';
import { Text } from '../../theme';
import { Button } from './index';

export interface InlineOption {
  label: string;
  onPress: () => void;
}

/** 응답 전에는 버튼들, 응답 후에는 결과 문구와 "되돌리기". */
export function InlineResponse({
  options,
  result,
  onUndo,
}: {
  options: InlineOption[];
  result: string | null;
  onUndo: () => void;
}) {
  if (result === null) {
    return (
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {options.map((o, i) => (
          <Button
            key={o.label}
            variant={i === 0 ? 'primary' : 'secondary'}
            title={o.label}
            onPress={o.onPress}
          />
        ))}
      </View>
    );
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
      }}
    >
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontWeight: '600' }}>
        {result}
      </Text>
      <Button variant="ghost" title="되돌리기" onPress={onUndo} />
    </View>
  );
}
