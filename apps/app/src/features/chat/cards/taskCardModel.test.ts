import { describe, expect, it } from 'vitest';
import { SCOPES, formatRemaining } from './taskCardModel';

describe('formatRemaining', () => {
  it('분:초로 표시한다', () => {
    expect(formatRemaining(180)).toBe('3:00');
    expect(formatRemaining(75)).toBe('1:15');
    expect(formatRemaining(9.9)).toBe('0:09');
  });
  it('0 미만은 0:00', () => {
    expect(formatRemaining(-5)).toBe('0:00');
  });
});

describe('SCOPES', () => {
  it('1회, 작업, 기간, 항상 순서', () => {
    expect(SCOPES.map((s) => s.value)).toEqual(['once', 'task', 'period', 'always']);
  });
});
