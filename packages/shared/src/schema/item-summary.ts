import { z } from 'zod';

// D-517 정리한 제목 결과의 모양과 마지막 문. 모델을 부르는 쪽(다음 카드)은 이 파일의 cleanSummary만 거쳐 값을 저장한다.
// 규칙 6: 날짜는 DB 값에서만 보인다. 그래서 정리한 글에는 날짜·시각 모양과 주소가 들어갈 수 없다.
// 모델이 학생·교수 글에 숨은 지시를 따라 주소나 보이지 않는 글자를 실어 와도, 여기서 그 칸이 null로 비워진다.
// 낱말 거르기가 아니라 글자 모양(제어·영폭·양방향 문자, 주소 꼴, 날짜·시각 꼴)만 본다. 뜻이 날짜인지 아닌지는 보지 않는다.

export const SUMMARY_KINDS = ['assignment', 'discussion', 'event'] as const;
export const summaryKindSchema = z.enum(SUMMARY_KINDS);
export type SummaryKind = z.infer<typeof summaryKindSchema>;

/** 글 칸 길이 상한(글자 수, 코드 포인트). 046의 DB 검사(40·100·60)보다 촘촘하다. scope 범위, bring 챙길 것(D-572) */
export const SUMMARY_MAX = { title: 20, what: 50, where: 30, scope: 40, bring: 60 } as const;

/** 정리 형식 판. 1은 범위·챙길 것이 없던 옛 형식 */
export const SUMMARY_VERSION = 2;

const cpLen = (s: string): number => Array.from(s).length;
const bounded = (min: number, max: number) =>
  z.string().refine((s) => cpLen(s) >= min && cpLen(s) <= max);

/** 모델이 돌려주는 정리 결과 모양(what·where는 비어도 된다) */
export const itemSummarySchema = z.object({
  title: bounded(1, SUMMARY_MAX.title),
  what: bounded(0, SUMMARY_MAX.what),
  where: bounded(0, SUMMARY_MAX.where),
  scope: bounded(0, SUMMARY_MAX.scope).optional(),
  bring: bounded(0, SUMMARY_MAX.bring).optional(),
  kind: summaryKindSchema,
});
export type ItemSummaryRaw = z.infer<typeof itemSummarySchema>;

/** cleanSummary가 돌려주는, 저장해도 되는 값. 빈 칸은 null */
export interface ItemSummary {
  title: string;
  what: string | null;
  where: string | null;
  scope?: string | null;
  bring?: string | null;
  kind: SummaryKind;
}

/** 상세 값 칸(정리 단계와 대화 등록이 같이 쓴다) */
export type DetailField = 'where' | 'scope' | 'bring';
/** 걸린 이유. 입력 글 조각은 담지 않는다 */
export type DetailReason = 'empty' | 'too_long' | 'bad_shape';
export type DetailResult = { ok: true; value: string } | { ok: false; reason: DetailReason };
const DETAIL_FIELDS: readonly DetailField[] = ['where', 'scope', 'bring'];

// 줄바꿈류는 한 칸 공백으로(낱말이 붙지 않게), 나머지 보이지 않는 글자는 지운다
const BREAKS = /[\t\n\r\v\f\u0085\u2028\u2029]/g;
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}͏ᅟᅠ឴឵᠋-᠏ㅤ︀-️ﾠ\u{E0100}-\u{E01EF}]/gu;
const DOT_LIKE = /[。｡․‧﹒]/g;
const NON_ASCII_DIGIT = /(?![0-9])\p{Nd}/u;

const URL_SHAPES = [
  /[a-z][a-z0-9+.-]*\s*:\s*\/\s*\/|www\s*\.|\]\s*\(|(?:mailto|javascript)\s*:/i,
  // 공백·결합 문자로 쪼갠 꼴('ht tp://', 'h̸ttp://')
  /:\/\//,
];

const R = String.raw;
const MON = R`(?:0?[1-9]|1[0-2])`;
const DAY = R`(?:0?[1-9]|[12]\d|3[01])`;
const MONTHS = R`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)`;
const DATE_SHAPES = [
  // 2026-12-03, 2026.12.03, 2026/12, 2026-12
  new RegExp(R`(?<!\d)(?:19|20)\d{2}\s*[-/.]\s*${MON}(?!\d)`),
  // 20261203
  new RegExp(R`(?<!\d)(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?!\d)`),
  // 12/3, 12.3, 11.20
  new RegExp(R`(?<!\d)${MON}\s*[/.]\s*${DAY}(?!\d)`),
  // 23:59, 9:05
  /(?<!\d)\d{1,2}\s*:\s*[0-5]\d(?!\d)/,
  // 2026년, 12월, 3일(3일차는 이름), 3시(2시간은 길이), 日本어 꼴
  /\d\s*[년年]/,
  /\d\s*[월月](?!\s*요)/,
  /\d\s*[일日](?!\s*[차次])/,
  /\d\s*[시時](?!\s*[간間])/,
  // 오후 3, 3pm, 3 a.m.
  /(?:오전|오후)\s*\d/,
  /\b(?:a\.?m|p\.?m)\.?\s*\d/i,
  /\d\s*(?:a\.?m|p\.?m)(?![a-z])/i,
  // Dec 3, December 3rd, 3 Dec
  new RegExp(R`\b${MONTHS}\.?\s*\d{1,2}(?!\d)`, 'i'),
  new RegExp(R`\d{1,2}(?:st|nd|rd|th)?\s*(?:of\s+)?${MONTHS}\b`, 'i'),
];

/**
 * 칸 하나를 닦고 이유를 낸다(규칙의 본체는 여기 하나다). 길이를 넘거나 주소·날짜·시각 모양이 있으면 걸린다
 * (자르지 않는다: 잘린 글은 뜻이 바뀐다).
 */
function checkCell(value: unknown, max: number): DetailResult {
  if (typeof value !== 'string') return { ok: false, reason: 'empty' };
  const strip = (s: string) => s.replace(BREAKS, ' ').replace(INVISIBLE, '');
  const text = strip(strip(value).normalize('NFKC'))
    .replace(DOT_LIKE, '.')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length === 0) return { ok: false, reason: 'empty' };
  if (cpLen(text) > max) return { ok: false, reason: 'too_long' };
  if (NON_ASCII_DIGIT.test(text)) return { ok: false, reason: 'bad_shape' };
  const probe = text.replace(/[\s\p{M}]/gu, '');
  if (URL_SHAPES[0]!.test(text) || URL_SHAPES[1]!.test(probe)) {
    return { ok: false, reason: 'bad_shape' };
  }
  if (DATE_SHAPES.some((re) => re.test(text))) return { ok: false, reason: 'bad_shape' };
  return { ok: true, value: text };
}

function cleanCell(value: unknown, max: number): string | null {
  const r = checkCell(value, max);
  return r.ok ? r.value : null;
}

/** 상세 값(어디에·범위·챙길 것) 칸 하나를 닦는다. 상한은 칸 이름으로 정한다(where 30, scope 40, bring 60) */
export function cleanDetail(raw: unknown, field: DetailField): DetailResult {
  if (!DETAIL_FIELDS.includes(field)) throw new Error('item_summary.bad_field');
  return checkCell(raw, SUMMARY_MAX[field]);
}

/**
 * 모델이 만든 정리 결과를 저장해도 되는 값으로 닦는다(모델을 믿지 않는 마지막 문).
 * 칸마다 따로 본다: 걸린 칸은 null. title이 비면 결과 전체를 버린다(null, 앱은 원제로 물러난다).
 * kind가 맞지 않거나 객체가 아니어도 null이다.
 */
export function cleanSummary(raw: unknown): ItemSummary | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const kind = summaryKindSchema.safeParse(r.kind);
  if (!kind.success) return null;
  const title = cleanCell(r.title, SUMMARY_MAX.title);
  if (title === null) return null;
  return {
    title,
    what: cleanCell(r.what, SUMMARY_MAX.what),
    where: cleanCell(r.where, SUMMARY_MAX.where),
    scope: cleanCell(r.scope, SUMMARY_MAX.scope),
    bring: cleanCell(r.bring, SUMMARY_MAX.bring),
    kind: kind.data,
  };
}
