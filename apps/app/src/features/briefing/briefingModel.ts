import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';

/** 오늘(서울)이 월요일이면 '월요일 브리핑', 아니면 요일을 말하지 않는 제목. */
export function briefingLabel(now: Date): string {
  return new Date(`${seoulYmd(now)}T00:00:00Z`).getUTCDay() === 1
    ? '월요일 브리핑'
    : '이번 주 브리핑';
}

/** 인사 제목. 이름을 모르면 이름 없는 문장으로 쓴다(' 님,'으로 시작하지 않는다). */
export function briefingHeadline(name: string, count: number): string {
  const who = name.trim();
  const body = count > 0 ? `이번 주는 마감 ${count}건이에요.` : '이번 주는 남은 마감이 없어요.';
  return who ? `${who} 님, ${body}` : body;
}
