// 대화 담당이 조회 도구로 바로 보여 주는 답(D-48). 날짜·제목·링크는 DB 값에서 넣는다(규칙 6). 모델 말풍선은 숫자·날짜를 못 쓴다.
import { formatDay, seoulYmd } from '../date/seoul';

const MAX_LINES = 10;

/** 앞으로의 마감 목록. 호출자가 정렬한 순서대로 번호를 붙인다(item_update가 같은 번호로 고른다) */
export function deadlinesText(items: { title: string; due_at: string }[], now: Date): string {
  if (items.length === 0) return '앞으로 남은 마감이 없어요';
  const lines = items
    .slice(0, MAX_LINES)
    .map((i, n) => `${n + 1}. ${formatDay(seoulYmd(new Date(i.due_at)), now, 'short')} ${i.title}`);
  if (items.length > MAX_LINES) lines.push(`외 ${items.length - MAX_LINES}건`);
  return ['남은 마감이에요', ...lines].join('\n');
}

/** 공지 검색 결과 */
export function noticesText(hits: { title: string; url: string | null }[]): string {
  if (hits.length === 0) return '맞는 공지를 찾지 못했어요';
  return [
    '찾은 공지예요',
    ...hits.slice(0, MAX_LINES).map((h) => `- ${h.title}${h.url ? ` ${h.url}` : ''}`),
  ].join('\n');
}
