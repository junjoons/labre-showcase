import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CARD_GAP, cardFocus, type CardFocusInput } from './cardFocus';

const base: CardFocusInput = {
  cardFieldFocused: true,
  keyboardHeight: 336,
  composerHeight: 74,
  tabBarHeight: 34,
  screenHeight: 852,
  cardButtonBottom: 400,
};

describe('cardFocus', () => {
  it('칸에 초점이고 키보드가 올라오면 입력창·탭 바를 숨기고 여백은 키보드 + 12', () => {
    const o = cardFocus(base);
    expect(o.hideComposer).toBe(true);
    expect(o.hideTabBar).toBe(true);
    expect(o.listBottomInset).toBe(336 + CARD_GAP);
    expect(o.scrollToOffset).toBeNull();
  });

  it('카드 단추가 키보드 위 12보다 아래면 그만큼 올린다', () => {
    const limit = 852 - 336 - 12;
    expect(cardFocus({ ...base, cardButtonBottom: limit }).scrollToOffset).toBeNull();
    expect(cardFocus({ ...base, cardButtonBottom: limit + 1 }).scrollToOffset).toBe(1);
    expect(cardFocus({ ...base, cardButtonBottom: 700 }).scrollToOffset).toBe(700 - limit);
  });

  it('초점이 없으면 입력창 + 탭 바 + 12 여백이고 아무것도 숨기지 않는다', () => {
    const o = cardFocus({ ...base, cardFieldFocused: false, cardButtonBottom: 800 });
    expect(o).toEqual({
      hideComposer: false,
      hideTabBar: false,
      listBottomInset: 74 + 34 + 12,
      scrollToOffset: null,
    });
  });

  it('키보드 0(초점은 있으나 아직 안 올라옴)이면 평상시와 같다', () => {
    const o = cardFocus({ ...base, keyboardHeight: 0, cardButtonBottom: 800 });
    expect(o.hideComposer).toBe(false);
    expect(o.hideTabBar).toBe(false);
    expect(o.listBottomInset).toBe(74 + 34 + 12);
    expect(o.scrollToOffset).toBeNull();
  });

  it('iPhone SE(높이 667, 키보드 약 36%)에서도 단추가 키보드 위 12에 선다', () => {
    const kb = 260;
    const o = cardFocus({ ...base, screenHeight: 667, keyboardHeight: kb, cardButtonBottom: 600 });
    expect(o.listBottomInset).toBe(kb + 12);
    expect(o.scrollToOffset).toBe(600 - (667 - kb - 12));
  });

  it('가장 큰 글자로 입력창이 커져도 평상시 여백이 그만큼 커진다', () => {
    const big = cardFocus({ ...base, cardFieldFocused: false, composerHeight: 190 });
    expect(big.listBottomInset).toBe(190 + 34 + 12);
    // 키보드 위에서는 입력창이 숨어 크기가 여백에 들어가지 않는다
    const up = cardFocus({ ...base, composerHeight: 190 });
    expect(up.listBottomInset).toBe(336 + 12);
  });
});

describe('대화 목록 탭 처리(소스 문자열)', () => {
  it('대화 목록이 keyboardShouldPersistTaps="handled"를 건다', () => {
    const src = readFileSync(fileURLToPath(new URL('./ChatScreen.tsx', import.meta.url)), 'utf8');
    expect(src).toContain('keyboardShouldPersistTaps="handled"');
  });
});
