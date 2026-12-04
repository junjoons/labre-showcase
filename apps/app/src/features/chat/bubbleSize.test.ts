import { describe, expect, it } from 'vitest';
import { TYPE_SCALE } from '../../theme/textStyle';
import {
  BULLET_GAP,
  blockGapBefore,
  bubbleCorners,
  bubbleMaxWidth,
  bubbleTextVariant,
  bubbleWidthStyle,
  bulletColumnWidth,
  listItemBodyStyle,
  markdownSpacing,
} from './bubbleSize';
import { DEADLINES_REPLY } from './qaChatFixture';
import { isRich, parseMarkdown, type Block } from './markdown';

describe('bubbleMaxWidth(말풍선 최대 폭)', () => {
  it('내 말풍선 280(좁은 화면 82%), Labre 말풍선은 창 폭 − 56', () => {
    expect(bubbleMaxWidth(true, 393)).toBe(280);
    expect(bubbleMaxWidth(true, 320)).toBeCloseTo(262.4);
    expect(bubbleMaxWidth(false, 402)).toBe(346);
    expect(bubbleMaxWidth(false, 393)).toBe(337);
    expect(bubbleMaxWidth(false, 320)).toBe(264);
  });
});

describe('bubbleWidthStyle(말풍선 폭)', () => {
  it('목록·칩이 든 Labre 말풍선은 대화 줄 폭 전부(창 폭 − 좌우 여백 16씩)', () => {
    expect(bubbleWidthStyle({ mine: false, rich: true, windowWidth: 402 })).toEqual({ width: 370 });
    expect(bubbleWidthStyle({ mine: false, rich: true, windowWidth: 393 })).toEqual({ width: 361 });
    expect(bubbleWidthStyle({ mine: false, rich: true, windowWidth: 320 })).toEqual({ width: 288 });
  });
  it('짧은 Labre 말은 글 길이만큼, 최대 창 폭 − 56', () => {
    expect(bubbleWidthStyle({ mine: false, rich: false, windowWidth: 402 })).toEqual({
      maxWidth: 346,
    });
  });
  it('학생 말풍선과 템플릿 문구(plain)는 그대로', () => {
    expect(bubbleWidthStyle({ mine: true, rich: true, windowWidth: 393 })).toEqual({
      maxWidth: 280,
    });
    expect(bubbleWidthStyle({ mine: false, plain: true, rich: true, windowWidth: 393 })).toEqual({
      maxWidth: 296,
    });
    expect(bubbleWidthStyle({ mine: false, plain: true, rich: false, windowWidth: 320 })).toEqual({
      maxWidth: 320 * 0.82,
    });
  });
});

describe('markdownSpacing(간격)', () => {
  it('보통 글자: 문단 사이 13, 항목 10, 칩·제목 앞 18, 칩 아래 첫 항목 8, 문단 안 줄 4', () => {
    expect(markdownSpacing(1)).toEqual({ block: 13, item: 10, head: 18, afterChip: 8, line: 4 });
  });
  it('문단 사이(D-236)는 줄바꿈 간격보다 뚜렷이 크고 목록 항목 간격과 구분되며 12~14 안이다', () => {
    const s = markdownSpacing(1);
    expect(s.block).toBeGreaterThanOrEqual(12);
    expect(s.block).toBeLessThanOrEqual(14);
    expect(s.block).toBeGreaterThanOrEqual(s.line * 3);
    expect(s.block - s.item).toBeGreaterThanOrEqual(3);
  });
  it('글자 배율을 곱하고 1~1.6으로 묶는다', () => {
    expect(markdownSpacing(1.5)).toEqual({
      block: 19.5,
      item: 15,
      head: 27,
      afterChip: 12,
      line: 6,
    });
    expect(markdownSpacing(3).head).toBeCloseTo(28.8);
    expect(markdownSpacing(0.8)).toEqual(markdownSpacing(1));
  });
});

describe('blockGapBefore(블록 앞 간격)', () => {
  const s = markdownSpacing(1);
  const [chip, list, para, heading] = parseMarkdown(
    '### 📝 과제\n- 가\n\n문단\n\n## 제목',
  ) as Block[];
  it('첫 블록은 0(칩·제목이어도)', () => {
    expect(blockGapBefore(undefined, chip!, s)).toBe(0);
    expect(blockGapBefore(undefined, heading!, s)).toBe(0);
  });
  it('칩·제목 앞 18, 칩 바로 아래 8, 그 밖 13', () => {
    expect(chip!.type).toBe('chip');
    expect(blockGapBefore(para, chip!, s)).toBe(18);
    expect(blockGapBefore(para, heading!, s)).toBe(18);
    expect(blockGapBefore(chip, list!, s)).toBe(8);
    expect(blockGapBefore(list, para!, s)).toBe(13);
  });
});

describe('글머리 칸(고정 폭 + 6)', () => {
  it("'•' 16, 번호 26, 간격 6. 큰 글자에서는 같은 배율로 커진다", () => {
    expect(bulletColumnWidth(false, 1)).toBe(16);
    expect(bulletColumnWidth(true, 1)).toBe(26);
    expect(bulletColumnWidth(true, 1.6)).toBeCloseTo(41.6);
    expect(bulletColumnWidth(false, 2)).toBeCloseTo(25.6);
    expect(BULLET_GAP).toBe(6);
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
  it('넓은 말풍선(고정 폭)으로 그려져 목록 본문이 내용 폭 측정에 기대지 않는다', () => {
    const rich = isRich(parseMarkdown(DEADLINES_REPLY));
    expect(rich).toBe(true);
    expect(bubbleWidthStyle({ mine: false, rich, windowWidth: 393 })).toEqual({ width: 361 });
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

describe('bubbleTextVariant(말풍선 글자 단계)', () => {
  it('일반 말풍선은 chatBody(17), 상태 안내는 statusLine(17)을 쓴다', () => {
    expect(bubbleTextVariant()).toBe('chatBody');
    expect(bubbleTextVariant(false)).toBe('chatBody');
    expect(bubbleTextVariant(true)).toBe('statusLine');
    expect(TYPE_SCALE[bubbleTextVariant()].size).toBe(17);
    expect(TYPE_SCALE[bubbleTextVariant(true)].size).toBe(17);
  });
});
