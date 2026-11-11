import { describe, expect, it } from 'vitest';
import { bubbleCorners, bubbleMaxWidth, listItemBodyStyle } from './bubbleSize';
import { DEADLINES_REPLY } from './qaChatFixture';
import { parseMarkdown } from './markdown';

describe('bubbleMaxWidth(말풍선 최대 폭)', () => {
  it('내 말풍선 280, Labre 말풍선 296, 좁은 화면은 82%', () => {
    expect(bubbleMaxWidth(true, 393)).toBe(280);
    expect(bubbleMaxWidth(false, 393)).toBe(296);
    expect(bubbleMaxWidth(false, 320)).toBeCloseTo(262.4);
  });
});

describe('listItemBodyStyle(목록 행 본문)', () => {
  // 말풍선은 내용 폭에 맞춰 줄어드는 상자다. 본문이 flex:1(flexBasis 0)이면 재는 동안 폭이 0이 되어 단어마다 줄이 바뀐다.
  it('내용 폭에서 시작해 줄어들기만 한다(flex 늘리기·flexBasis 0 금지)', () => {
    expect(listItemBodyStyle.flexShrink).toBe(1);
    expect(listItemBodyStyle).not.toHaveProperty('flex');
    expect(listItemBodyStyle).not.toHaveProperty('flexGrow');
    expect(listItemBodyStyle).not.toHaveProperty('flexBasis');
  });
});

describe('D-53 재현 픽스처', () => {
  it('제목 줄 하나 + 번호 6개 목록으로 읽힌다', () => {
    const blocks = parseMarkdown(DEADLINES_REPLY);
    expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'list']);
    const list = blocks[1];
    expect(list?.type === 'list' && list.ordered && list.items.length).toBe(6);
  });
});

describe('bubbleCorners(말풍선 모서리, v3)', () => {
  it('모서리 22, 꼬리 쪽 아래 모서리만 8(보낸 말풍선은 오른쪽, 받은 말풍선은 왼쪽)', () => {
    expect(bubbleCorners(true)).toEqual({
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderBottomLeftRadius: 22,
      borderBottomRightRadius: 8,
    });
    expect(bubbleCorners(false)).toEqual({
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderBottomLeftRadius: 8,
      borderBottomRightRadius: 22,
    });
  });
});
