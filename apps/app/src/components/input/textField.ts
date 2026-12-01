// 공용 입력칸 TextField의 값. D-257이 모았고 D-258이 시안 '입력칸' 값(높이 50, 모서리 12, 회색 채움,
// 초점 때 강조색 테두리 2, 글자 17, 칸 이름 15/600)을 입혔다. 금고 입력은 금고 카드(D-260)에서 옮긴다.
import type { TextInputProps, TextStyle } from 'react-native';
import type { AppTheme } from '../../theme/appColors';
import type { TextVariant } from '../../theme/textStyle';
import { RADIUS } from '../../theme/tokens';

/** 입력 글자 17. */
export const TEXT_FIELD_VARIANT: TextVariant = 'statusLine';
/** 칸 위 이름 15/600. */
export const TEXT_FIELD_LABEL_VARIANT: TextVariant = 'sectionLabel';

/** 테두리는 늘 2 자리를 차지하고 초점 때만 색을 입힌다(초점이 바뀌어도 글자가 움직이지 않게). */
export function textFieldStyle(c: AppTheme, focused: boolean): TextStyle {
  return {
    minHeight: 50,
    borderRadius: RADIUS.input,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: focused ? c.accent : 'transparent',
    color: c.fg,
    backgroundColor: c.fill,
  };
}

/**
 * label은 읽기 이름이자 기본 자리표시 글이다. secure면 입력을 가리고 자동 고침류를 끈다
 * (호출처가 autoCorrect를 켜도 보안 입력에서는 끈다: 비밀번호가 사전·제안에 남지 않게).
 */
export function textFieldBehavior(o: {
  label?: string;
  placeholder?: string;
  secure?: boolean;
  autoCorrect?: boolean;
}): Partial<TextInputProps> {
  return {
    ...(o.label !== undefined
      ? { accessibilityLabel: o.label, placeholder: o.placeholder ?? o.label }
      : o.placeholder !== undefined
        ? { placeholder: o.placeholder }
        : {}),
    ...(o.secure
      ? { secureTextEntry: true, autoCorrect: false, autoCapitalize: 'none', spellCheck: false }
      : o.autoCorrect !== undefined
        ? { autoCorrect: o.autoCorrect }
        : {}),
  };
}
