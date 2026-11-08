import { useEffect, useState } from 'react';
import { Pressable, Settings, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inputTextProps, Text, useTheme } from '../../theme';
import { Icon } from '../../components/icons';
import {
  canSend,
  composerExpanded,
  composerExpansion,
  composerHeights,
  composerInputHeights,
  textToSend,
} from './composerLogic';
import type { KeyboardFrame } from './useKeyboardFrame';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

// 전송은 버튼으로만 한다. 멀티라인 입력의 엔터는 줄바꿈이라, 한글 IME 조합 확정 엔터가 전송되지 않는다.
// 입력창의 위치·펼침은 모두 키보드 프레임 값(keyboard.progress) 하나에서 UI 스레드가 프레임마다 계산한다. 별도 타이머·LayoutAnimation 없음.

export function Composer({
  onSend,
  onRecord,
  onAttach,
  attachment,
  keyboard,
}: {
  onSend: (text: string) => void;
  onRecord: () => void;
  /** 있으면 첨부 버튼을 보인다(Supabase 모드). */
  onAttach?: () => void;
  attachment?: string;
  keyboard: KeyboardFrame;
}) {
  const { colors } = useTheme();
  const input = inputTextProps('body');
  // QA 빌드 전용: launch arg `-qaComposer focus|multi` 로 포커스 상태를 연다. 일반 번들에는 들어가지 않는다.
  const qa =
    process.env.EXPO_PUBLIC_QA === '1'
      ? (require('./qaChatFixture') as typeof import('./qaChatFixture')).readQaComposer((k) =>
          Settings.get(k),
        )
      : null;
  const [text, setText] = useState(qa?.text ?? '');
  const { fontScale } = useWindowDimensions();
  const heights = composerHeights(fontScale);
  const insets = useSafeAreaInsets();
  const filled = canSend(text);

  // 펼친 정도 0~1: 글이 있으면 1, 없으면 키보드 진행도. 접근성·눌림 상태는 이 값이 절반을 넘을 때 바뀐다.
  const filledSv = useSharedValue(composerExpanded(false, text) ? 1 : 0);
  useEffect(() => {
    filledSv.value = filled ? 1 : 0;
  }, [filled, filledSv]);
  const expansion = useDerivedValue(() =>
    composerExpansion(keyboard.progress.value, filledSv.value === 1),
  );
  const [expanded, setExpanded] = useState(filled);
  useAnimatedReaction(
    () => expansion.value > 0.5,
    (now, prev) => {
      if (now !== prev) scheduleOnRN(setExpanded, now);
    },
  );

  // 녹음·첨부 묶음의 원래 폭(한 번 잰다). 펼치면 폭과 투명도가 0으로 줄어 입력칸이 넓어진다.
  const sideW = useSharedValue(0);
  const sideStyle = useAnimatedStyle(() => ({
    width: sideW.value * (1 - expansion.value),
    opacity: 1 - expansion.value,
  }));
  const inputStyle = useAnimatedStyle(() => {
    const e = expansion.value;
    const h = composerInputHeights(heights, e);
    return {
      minHeight: h.min,
      maxHeight: h.max,
      borderRadius: 23 - e,
      // 펼치면 보내기 버튼이 입력칸 오른쪽 아래에 겹친다.
      paddingRight: 16 + 42 * e,
    };
  });
  // 보내기 버튼: 접힘에서는 입력칸 오른쪽 옆, 펼치면 입력칸 오른쪽 아래 안쪽으로 겹쳐 들어간다.
  const sendStyle = useAnimatedStyle(() => {
    const e = expansion.value;
    return {
      marginLeft: 8 - 50 * e,
      marginRight: 8 * e,
      marginBottom: ((heights.collapsedMin - 34) / 2) * (1 - e) + 6 * e,
    };
  });

  const send = () => {
    if (!filled) return;
    onSend(textToSend(text));
    setText('');
  };
  const sideMargin = (heights.collapsedMin - 44) / 2;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: 12,
        // 키보드가 올라올 때 이 여백(홈 인디케이터 영역)은 묶음 이동(stickyTranslateY)이 되돌려 준다.
        paddingBottom: 12 + insets.bottom,
      }}
    >
      <Animated.View
        style={[{ alignSelf: 'stretch', overflow: 'hidden' }, sideStyle]}
        pointerEvents={expanded ? 'none' : 'auto'}
        accessibilityElementsHidden={expanded}
        importantForAccessibility={expanded ? 'no-hide-descendants' : 'auto'}
      >
        <View
          onLayout={(e) => {
            sideW.value = e.nativeEvent.layout.width;
          }}
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            flexDirection: 'row',
            alignItems: 'flex-end',
            paddingRight: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="녹음"
            onPress={onRecord}
            style={{
              minHeight: 44,
              justifyContent: 'center',
              borderRadius: 22,
              paddingHorizontal: 14,
              marginBottom: sideMargin,
              backgroundColor: colors.recBg,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="mic" size={16} color={colors.recFg} />
              <Text variant="subhead" style={{ color: colors.recFg, fontWeight: '700' }}>
                녹음
              </Text>
            </View>
          </Pressable>
          {onAttach ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={attachment ? `첨부 ${attachment}` : '파일 첨부'}
              onPress={onAttach}
              style={{
                minHeight: 44,
                justifyContent: 'center',
                paddingHorizontal: 8,
                marginLeft: 8,
                marginBottom: sideMargin,
              }}
            >
              <Icon name={attachment ? 'check' : 'paperclip'} size={20} color={colors.fg2} />
            </Pressable>
          ) : null}
        </View>
      </Animated.View>
      <AnimatedTextInput
        accessibilityLabel="메시지"
        placeholder="Labre에게 묻기"
        placeholderTextColor={colors.fg3}
        value={text}
        onChangeText={setText}
        autoFocus={qa !== null}
        multiline
        submitBehavior="newline"
        {...input}
        style={[
          input.style,
          {
            flex: 1,
            paddingHorizontal: 16,
            paddingVertical: 10,
            color: colors.fg,
            backgroundColor: colors.fill,
          },
          inputStyle,
        ]}
      />
      <Animated.View style={sendStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="보내기"
          accessibilityState={{ disabled: !filled }}
          onPress={send}
          hitSlop={5}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: filled ? colors.accent : colors.fill,
          }}
        >
          <Icon name="arrow-up" size={18} color={filled ? colors.accentFg : colors.fg3} />
        </Pressable>
      </Animated.View>
    </View>
  );
}
