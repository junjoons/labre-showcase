import { dDay } from '../../../../packages/shared/src/date/seoul';

const KST = 9 * 3600000;

function ms(iso: string | null | undefined): number {
  if (!iso) return Number.NaN;
  // Postgres 마이크로초(.123456)는 ms로 줄여 읽는다.
  return Date.parse(iso.replace(/(\.\d{3})\d+/, '$1'));
}

/** 가장 늦은 시각 문자열. 읽을 수 있는 값이 없으면 null. */
export function latestIso(list: (string | null | undefined)[]): string | null {
  let best: string | null = null;
  let bestMs = Number.NEGATIVE_INFINITY;
  for (const s of list) {
    const t = ms(s);
    if (!Number.isNaN(t) && t > bestMs) {
      best = s!;
      bestMs = t;
    }
  }
  return best;
}

/** 마지막 동기화 시각을 "오늘 06:00"처럼. 데이터가 없으면 null. 서울 시각. */
export function syncTime(iso: string | null | undefined, now: Date): string | null {
  const t = ms(iso);
  if (Number.isNaN(t)) return null;
  const kst = new Date(t + KST);
  const time = kst.toISOString().slice(11, 16);
  const ymd = kst.toISOString().slice(0, 10);
  const ago = -dDay(ymd, now);
  if (ago <= 0) return `오늘 ${time}`;
  if (ago === 1) return `어제 ${time}`;
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${time}`;
}

/** "오늘 06:00 확인" 같은 문구. 데이터가 없으면 null(줄을 숨긴다). */
export function syncLabel(iso: string | null | undefined, now: Date): string | null {
  const t = syncTime(iso, now);
  return t === null ? null : `${t} 확인`;
}
