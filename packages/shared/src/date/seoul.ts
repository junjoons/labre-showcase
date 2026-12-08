// 서울은 UTC+9 고정(DST 없음). 시스템 TZ를 쓰지 않고 UTC 필드만 읽는다.
const OFFSET_MS = 9 * 3600_000;
const DAY_MS = 86400_000;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const shifted = (d: Date) => new Date(d.getTime() + OFFSET_MS);
const pad = (n: number) => String(n).padStart(2, '0');
const ymdOf = (s: Date) =>
  `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}`;
const dayNum = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`) / DAY_MS;

/** 서울 기준 날짜 YYYY-MM-DD */
export const seoulYmd = (d: Date): string => ymdOf(shifted(d));

/** 서울 기준 오늘 대비 일수 차이 (오늘=0, 내일=1) */
export const dDay = (ymd: string, now: Date): number => dayNum(ymd) - dayNum(seoulYmd(now));

/** 'short' → 3/5(목). 기본: 내일이면 "내일 · 3월 5일 목요일", 아니면 3/5(목) */
export function formatDay(ymd: string, now: Date, style: 'default' | 'short' = 'default'): string {
  const s = new Date(`${ymd}T00:00:00Z`);
  const m = s.getUTCMonth() + 1;
  const day = s.getUTCDate();
  const wd = WEEK[s.getUTCDay()];
  if (style === 'default' && dDay(ymd, now) === 1) return `내일 · ${m}월 ${day}일 ${wd}요일`;
  return `${m}/${day}(${wd})`;
}

/** 서울 기준 그 주 월요일 YYYY-MM-DD */
export function weekStart(d: Date): string {
  const s = shifted(d);
  const back = (s.getUTCDay() + 6) % 7;
  return ymdOf(new Date(s.getTime() - back * DAY_MS));
}

/** 21:00~08:00 (서울) */
export function isQuietHour(d: Date): boolean {
  const h = shifted(d).getUTCHours();
  return h >= 21 || h < 8;
}

/**
 * 서울 기준 이번 학기 시작일 YYYY-MM-DD.
 * 3~8월이면 그 해 3월 1일, 9~12월이면 그 해 9월 1일, 1~2월이면 앞 해 9월 1일.
 */
export function semesterStart(d: Date): string {
  const s = shifted(d);
  const y = s.getUTCFullYear();
  const m = s.getUTCMonth() + 1;
  if (m >= 3 && m <= 8) return `${y}-03-01`;
  if (m >= 9) return `${y}-09-01`;
  return `${y - 1}-09-01`;
}
