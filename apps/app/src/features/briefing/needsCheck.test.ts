import { describe, expect, it } from 'vitest';
import { briefingDdayTone, initialResponses, respond, undo, resultText } from './needsCheck';

describe('확인 필요 응답', () => {
  it('처음에는 응답이 null이다', () => {
    expect(initialResponses(['a'])).toEqual({ a: null });
    expect(resultText(null)).toBeNull();
  });

  it('yes와 no로 응답하면 해당 결과 문구가 나온다', () => {
    const yes = respond(initialResponses(['a']), 'a', 'yes');
    expect(yes.a).toBe('yes');
    expect(resultText(yes.a ?? null)).toBe('마감 목록에 넣었어요');

    const no = respond(initialResponses(['a']), 'a', 'no');
    expect(no.a).toBe('no');
    expect(resultText(no.a ?? null)).toBe('이 공지는 빼 드릴게요');
  });

  it('되돌리기는 응답을 null로 되돌리고 다른 항목은 건드리지 않는다', () => {
    const s = respond(respond(initialResponses(['a', 'b']), 'a', 'no'), 'b', 'yes');
    const back = undo(s, 'a');
    expect(back.a).toBeNull();
    expect(back.b).toBe('yes');
  });
});

describe('D-day 칩 톤', () => {
  it('브리핑의 D-day 칩은 모두 중립색이다', () => {
    expect(briefingDdayTone(1)).toBe('fill');
    expect(briefingDdayTone(2)).toBe('fill');
    expect(briefingDdayTone(0)).toBe('fill');
    expect(briefingDdayTone(4)).toBe('fill');
  });
});
