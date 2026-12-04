// 말풍선 크기 규칙. 말풍선은 내용 폭에 맞춰 최대 폭까지 커지고, 높이는 내용 전체를 감싼다.
// D-194: 목록·칩이 든 Labre 말풍선은 대화 줄 폭 전부, 짧은 말은 글 길이만큼.
import type { TextVariant } from '../../theme/textStyle';
import type { Block } from './markdown';

/** 대화 목록 좌우 여백(ChatScreen listContent padding 16) */
const LIST_SIDE = 16;

/** 말풍선 최대 폭. 내 말풍선 min(280, 82%), Labre 말풍선은 창 폭 − 56 */
export function bubbleMaxWidth(mine: boolean, windowWidth: number): number {
  return mine ? Math.min(280, windowWidth * 0.82) : windowWidth - 56;
}

/** 말풍선 폭 스타일. 넓은(rich) Labre 말풍선은 폭 고정, 나머지는 최대 폭. 템플릿 문구(plain)는 예전 그대로 min(296, 82%) */
export function bubbleWidthStyle(o: {
  mine: boolean;
  plain?: boolean;
  rich: boolean;
  windowWidth: number;
}): { width: number } | { maxWidth: number } {
  if (o.mine) return { maxWidth: bubbleMaxWidth(true, o.windowWidth) };
  if (o.plain) return { maxWidth: Math.min(296, o.windowWidth * 0.82) };
  if (o.rich) return { width: o.windowWidth - LIST_SIDE * 2 };
  return { maxWidth: bubbleMaxWidth(false, o.windowWidth) };
}

const scaleOf = (fontScale: number) => Math.min(1.6, Math.max(1, fontScale));

export type MarkdownSpacing = {
  block: number;
  item: number;
  head: number;
  afterChip: number;
  line: number;
};

/**
 * Markdown 말풍선 간격. 큰 글자에서는 글자 배율(1~1.6)을 곱한다.
 * 문단 사이(block)는 13(D-236): 묶은 말풍선의 문단이 줄바꿈(line 4)·목록 항목(item 10)보다 뚜렷이 떨어지되 빈 줄 하나보다는 좁게.
 */
export function markdownSpacing(fontScale: number): MarkdownSpacing {
  const k = scaleOf(fontScale);
  return { block: 13 * k, item: 10 * k, head: 18 * k, afterChip: 8 * k, line: 4 * k };
}

/** 블록 앞 간격: 첫 블록 0, 칩·제목 앞 head, 칩 바로 아래 afterChip, 그 밖 block */
export function blockGapBefore(prev: Block | undefined, cur: Block, s: MarkdownSpacing): number {
  if (!prev) return 0;
  if (cur.type === 'chip' || cur.type === 'heading') return s.head;
  if (prev.type === 'chip') return s.afterChip;
  return s.block;
}

/** 글머리 칸 고정 폭('•' 16, 번호 26). 글자와 같이 커져 긴 항목 둘째 줄이 글머리 뒤 글 시작에 맞는다. */
export function bulletColumnWidth(ordered: boolean, fontScale: number): number {
  return (ordered ? 26 : 16) * scaleOf(fontScale);
}
export const BULLET_GAP = 6;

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

/** 말풍선 본문 글자 단계. 상태 안내는 statusLine(17/24), 일반 말풍선은 chatBody(17/24). */
export function bubbleTextVariant(status?: boolean): TextVariant {
  return status ? 'statusLine' : 'chatBody';
}
