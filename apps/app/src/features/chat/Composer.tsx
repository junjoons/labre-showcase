import { useEffect, useState } from 'react';
import { Pressable, Settings, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inputTextProps, useTheme } from '../../theme';
import { Glass, GlassCircle, GlassGroup } from '../../components/glass';
import { Icon } from '../../components/icons';
import {
  CAPSULE_H,
  PAD_BOTTOM,
  PAD_TOP,
  composerControls,
  composerExpanded,
  composerExpansion,
  composerHeights,
  composerInputHeights,
  textToSend,
} from './composerLogic';
import type { KeyboardFrame } from './useKeyboardFrame';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const SEND_SIZE = 34;
const SEND_INSET_RIGHT = 8;

// 전송은 버튼으로만 한다. 멀티라인 입력의 엔터는 줄바꿈이라, 한글 IME 조합 확정 엔터가 전송되지 않는다.
// 입력창의 위치·펼침은 모두 키보드 프레임 값(keyboard.progress) 하나에서 UI 스레드가 프레임마다 계산한다. 별도 타이머·LayoutAnimation 없음.
// 유리 규칙(D-88): GlassView에 opacity 애니메이션·overflow hidden을 걸지 않는다. 움직이는 것은 입력 글 상자의 높이뿐이다.
// 모양(v3): 왼쪽 50 원형 유리 +(파일 첨부를 바로 연다, 늘 보임) + 오른쪽 50 높이 캡슐 유리 입력칸, 보내기 원은 입력칸 안 오른쪽 아래.

export function Composer({
  onSend,
  onAttach,
  attachment,
  keyboard,
}: {
  onSend: (text: string) => void;
  /** 있으면 + 가 파일 첨부를 연다(Supabase 모드). 없으면(목 모드) + 는 비활성으로 자리만 지킨다. */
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
  const controls = composerControls({ text, canAttach: !!onAttach, attachment });
  const filled = controls.send.enabled;

  // 펼친 정도 0~1: 글이 있으면 1, 없으면 키보드 진행도.
  const filledSv = useSharedValue(composerExpanded(false, text) ? 1 : 0);
  useEffect(() => {
    filledSv.value = filled ? 1 : 0;
  }, [filled, filledSv]);
  const expansion = useDerivedValue(() =>
    composerExpansion(keyboard.progress.value, filledSv.value === 1),
  );
  const inputStyle = useAnimatedStyle(() => {
    const h = composerInputHeights(heights, expansion.value);
    return { minHeight: h.min, maxHeight: h.max };
  });

  const send = () => {
    if (!controls.send.enabled) return;
    onSend(textToSend(text));
    setText('');
  };
  const sendBottom = (heights.collapsedMin - SEND_SIZE) / 2;
  return (
    <View
      style={{
        padding: 12,
        // 키보드가 올라올 때 이 여백(홈 인디케이터 영역)은 묶음 이동(stickyTranslateY)이 되돌려 준다.
        paddingBottom: 12 + insets.bottom,
      }}
    >
      <GlassGroup style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <GlassCircle
          size={50}
          label={controls.plus.label}
          disabled={!controls.plus.enabled}
          onPress={onAttach ?? noop}
        >
          <Icon
            name={controls.plus.icon}
            size={24}
            color={
              !controls.plus.enabled
                ? colors.fg3
                : controls.plus.icon === 'check'
                  ? colors.accentText
                  : colors.fg
            }
          />
        </GlassCircle>
        <Glass style={{ flex: 1, minHeight: CAPSULE_H, borderRadius: CAPSULE_H / 2 }}>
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
                paddingLeft: 18,
                paddingRight: SEND_INSET_RIGHT * 2 + SEND_SIZE,
                paddingTop: PAD_TOP,
                paddingBottom: PAD_BOTTOM,
                color: colors.fg,
              },
              inputStyle,
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="보내기"
            accessibilityState={{ disabled: !controls.send.enabled }}
            disabled={!controls.send.enabled}
            onPress={send}
            hitSlop={5}
            style={{
              position: 'absolute',
              right: SEND_INSET_RIGHT,
              bottom: sendBottom,
              width: SEND_SIZE,
              height: SEND_SIZE,
              borderRadius: SEND_SIZE / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.accent,
              opacity: controls.send.dimmed ? 0.35 : 1,
            }}
          >
            <Icon name="arrow-up" size={18} color={colors.accentFg} />
          </Pressable>
        </Glass>
      </GlassGroup>
    </View>
  );
}

const noop = () => undefined;
