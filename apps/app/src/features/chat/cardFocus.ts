// 대화 안 카드 칸(아이디·비밀번호)에 초점이 있을 때의 화면 배치(D-622, 시안 E2·F2). 순수 계산이라 시험으로 고정한다.

/** 목록 맨 아래·키보드 위 여백. 카드 단추·보안 줄이 키보드나 입력창에 붙지 않게 한다 */
export const CARD_GAP = 12;

export interface CardFocusInput {
  /** 카드 안 칸 하나라도 초점이 있다 */
  cardFieldFocused: boolean;
  /** 키보드가 가린 높이(pt). 0이면 내려가 있다 */
  keyboardHeight: number;
  /** 입력창 묶음 높이에서 탭 바 영역을 뺀 값(pt) */
  composerHeight: number;
  tabBarHeight: number;
  screenHeight: number;
  /** 카드 단추의 아래 끝 y(창 기준). 모르면 0 */
  cardButtonBottom: number;
}

export interface CardFocusOutput {
  hideComposer: boolean;
  hideTabBar: boolean;
  /** 목록 맨 아래 여백(pt) */
  listBottomInset: number;
  /** 내용을 위로 올릴 양(pt, 양수). 이미 키보드 위에 있으면 null */
  scrollToOffset: number | null;
}

export function cardFocus(i: CardFocusInput): CardFocusOutput {
  const covered = i.cardFieldFocused && i.keyboardHeight > 0;
  if (!covered) {
    return {
      hideComposer: false,
      hideTabBar: false,
      listBottomInset: i.composerHeight + i.tabBarHeight + CARD_GAP,
      scrollToOffset: null,
    };
  }
  const limit = i.screenHeight - i.keyboardHeight - CARD_GAP;
  const over = i.cardButtonBottom - limit;
  return {
    hideComposer: true,
    hideTabBar: true,
    listBottomInset: i.keyboardHeight + CARD_GAP,
    scrollToOffset: over > 0 ? over : null,
  };
}
