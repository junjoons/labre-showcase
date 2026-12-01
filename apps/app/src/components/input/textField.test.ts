import { describe, expect, it } from 'vitest';
import { APP_COLORS, APP_COLORS_HC } from '../../theme/appColors';
import { TYPE_SCALE } from '../../theme/textStyle';
import {
  textFieldBehavior,
  textFieldStyle,
  TEXT_FIELD_LABEL_VARIANT,
  TEXT_FIELD_VARIANT,
} from './textField';

const THEMES = [APP_COLORS.light, APP_COLORS.dark, APP_COLORS_HC.light, APP_COLORS_HC.dark];

describe('TextField(D-258 시안 값)', () => {
  // D-257은 학과 검색 입력칸 값(높이 44) 그대로였다. D-258이 시안 '입력칸' 값으로 바꾼다.
  it.each(THEMES)('높이 50, 모서리 12, 회색 채움, 초점 전에는 테두리 자리만(투명)', (c) => {
    expect(textFieldStyle(c, false)).toEqual({
      minHeight: 50,
      borderRadius: 12,
      paddingHorizontal: 12,
      borderWidth: 2,
      borderColor: 'transparent',
      color: c.fg,
      backgroundColor: c.fill,
    });
  });

  it.each(THEMES)('초점 때 강조색 테두리 2(글자 자리는 그대로)', (c) => {
    const s = textFieldStyle(c, true);
    expect(s.borderColor).toBe(c.accent);
    expect(s.borderWidth).toBe(2);
    expect(s.paddingHorizontal).toBe(textFieldStyle(c, false).paddingHorizontal);
  });

  it('입력 글자 17, 칸 이름 15/600', () => {
    expect(TYPE_SCALE[TEXT_FIELD_VARIANT].size).toBe(17);
    expect(TYPE_SCALE[TEXT_FIELD_LABEL_VARIANT].size).toBe(15);
    expect(TYPE_SCALE[TEXT_FIELD_LABEL_VARIANT].weight).toBe('600');
  });

  it('보안 입력은 가리고 자동 고침·대문자·맞춤법·자동 채움 제안을 끈다', () => {
    expect(textFieldBehavior({ secure: true })).toEqual({
      secureTextEntry: true,
      autoCorrect: false,
      autoCapitalize: 'none',
      spellCheck: false,
    });
  });

  it('일반 입력은 이름표를 자리표시 글로 쓰고 따로 덮어쓸 수 있다', () => {
    expect(textFieldBehavior({ label: '학과 이름 검색' })).toEqual({
      accessibilityLabel: '학과 이름 검색',
      placeholder: '학과 이름 검색',
    });
    expect(textFieldBehavior({ label: '이름', placeholder: '홍길동' })).toEqual({
      accessibilityLabel: '이름',
      placeholder: '홍길동',
    });
  });

  it('보안 입력은 호출처가 자동 고침을 켜도 끈 채로 둔다', () => {
    expect(textFieldBehavior({ secure: true, autoCorrect: true }).autoCorrect).toBe(false);
  });
});
