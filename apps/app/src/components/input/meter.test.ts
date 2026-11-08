import { describe, expect, it } from 'vitest';
import { filledCells, levelWord, progressRatio } from './meter';

describe('meter', () => {
  it('filledCells maps score 0..1 to 0..5 cells (5 only from 0.95)', () => {
    expect(filledCells(0)).toBe(0);
    expect(filledCells(0.5)).toBe(2);
    expect(filledCells(0.91)).toBe(4);
    expect(filledCells(0.97)).toBe(5);
    expect(filledCells(0.48)).toBe(2);
    expect(filledCells(0.94)).toBe(4);
    expect(filledCells(0.95)).toBe(5);
    expect(filledCells(1)).toBe(5);
    expect(filledCells(2)).toBe(5);
    expect(filledCells(-1)).toBe(0);
    expect(filledCells(NaN)).toBe(0);
  });
  it('levelWord', () => {
    expect(levelWord(0.8)).toBe('높음');
    expect(levelWord(0.3)).toBe('낮음');
  });
  it('progressRatio clamps', () => {
    expect(progressRatio(1, 3)).toBeCloseTo(1 / 3);
    expect(progressRatio(5, 3)).toBe(1);
    expect(progressRatio(1, 0)).toBe(0);
  });
});
