// 말풍선 크기 규칙. 말풍선은 내용 폭에 맞춰 최대 폭까지 커지고, 높이는 내용 전체를 감싼다.

/** 말풍선 최대 폭. 좁은 화면에서는 화면 폭의 82% */
export function bubbleMaxWidth(mine: boolean, windowWidth: number): number {
  return Math.min(mine ? 280 : 296, windowWidth * 0.82);
}

/**
 * 목록 행의 본문(글머리 옆). flex:1은 flexBasis 0이라 내용 폭에 맞추는 말풍선 안에서는 폭이 0으로 재어져
 * 단어마다 줄이 바뀐다. 내용 폭에서 시작해 최대 폭에서만 줄어들게 한다.
 */
export const listItemBodyStyle = { flexShrink: 1 } as const;

/** 말풍선 모서리(v3): 22, 꼬리 쪽(보낸 것은 오른쪽 아래, 받은 것은 왼쪽 아래)만 8 */
export function bubbleCorners(mine: boolean) {
  return {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: mine ? 22 : 8,
    borderBottomRightRadius: mine ? 8 : 22,
  } as const;
}
