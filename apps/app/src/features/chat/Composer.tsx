import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text, useTheme } from '../../theme';

// 전송은 버튼으로만 한다. 멀티라인 입력의 엔터는 줄바꿈이라, 한글 IME 조합 확정 엔터가 전송되지 않는다.
export function Composer({
  onSend,
  onRecord,
}: {
  onSend: (text: string) => void;
  onRecord: () => void;
}) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const filled = text.trim().length > 0;
  const send = () => {
    if (!filled) return;
    onSend(text.trim());
    setText('');
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="녹음"
        onPress={onRecord}
        style={{
          minHeight: 44,
          justifyContent: 'center',
          borderRadius: 22,
          paddingHorizontal: 14,
          backgroundColor: colors.recBg,
        }}
      >
        <Text size={14} style={{ color: colors.recFg, fontWeight: '700' }}>
          녹음
        </Text>
      </Pressable>
      <TextInput
        accessibilityLabel="메시지"
        placeholder="Labre에게 묻기"
        placeholderTextColor={colors.fg3}
        value={text}
        onChangeText={setText}
        multiline
        submitBehavior="newline"
        style={{
          flex: 1,
          minHeight: 44,
          maxHeight: 110,
          borderRadius: 22,
          paddingHorizontal: 16,
          paddingVertical: 10,
          fontSize: 15,
          color: colors.fg,
          backgroundColor: colors.fill,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="보내기"
        accessibilityState={{ disabled: !filled }}
        onPress={send}
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: filled ? colors.accent : colors.fill,
        }}
      >
        <Text style={{ color: filled ? colors.accentFg : colors.fg3, fontWeight: '700' }}>↑</Text>
      </Pressable>
    </View>
  );
}
