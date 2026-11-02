import { describe, expect, it } from 'vitest';
import { ddayLabel } from './ddayLabel';

describe('ddayLabel', () => {
  it('남은 일수는 D-n', () => {
    expect(ddayLabel(0)).toBe('D-0');
    expect(ddayLabel(3)).toBe('D-3');
  });
  it('지난 마감은 이중 마이너스 없이 마감 지남', () => {
    expect(ddayLabel(-242)).toBe('마감 지남');
    expect(ddayLabel(-1)).toBe('마감 지남');
  });
});
