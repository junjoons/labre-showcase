export function filledCells(score: number): number {
  if (!Number.isFinite(score)) return 0;
  const s = Math.min(1, Math.max(0, score));
  // 5칸은 0.95 이상만. 0.91은 4칸, 0.48은 2칸(와이어프레임 값과 같다).
  return s >= 0.95 ? 5 : Math.floor(s * 5);
}

export function levelWord(score: number): '높음' | '낮음' {
  return score >= 0.6 ? '높음' : '낮음';
}

export function progressRatio(step: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, step / total));
}
