export function filledCells(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.round(Math.min(1, Math.max(0, score)) * 5);
}

export function levelWord(score: number): '높음' | '낮음' {
  return score >= 0.6 ? '높음' : '낮음';
}

export function progressRatio(step: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, step / total));
}
