import type { TagTone } from '../../components/display/tagTone';

export type NeedsCheckAnswer = 'yes' | 'no';
export type NeedsCheckResponses = Record<string, NeedsCheckAnswer | null>;

export function initialResponses(ids: string[]): NeedsCheckResponses {
  return Object.fromEntries(ids.map((id) => [id, null]));
}

export function respond(
  state: NeedsCheckResponses,
  id: string,
  answer: NeedsCheckAnswer,
): NeedsCheckResponses {
  return { ...state, [id]: answer };
}

export function undo(state: NeedsCheckResponses, id: string): NeedsCheckResponses {
  return { ...state, [id]: null };
}

export function resultText(answer: NeedsCheckAnswer | null): string | null {
  if (answer === 'yes') return '마감 목록에 넣었어요';
  if (answer === 'no') return '이 공지는 빼 드릴게요';
  return null;
}

/** D-1 행만 강조색, 나머지 D-day 칩은 중립색. */
export function briefingDdayTone(days: number): TagTone {
  return days === 1 ? 'dday' : 'fill';
}
