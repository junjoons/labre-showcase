export type OfferOp = 'create' | 'update' | 'pause' | 'cancel';
export type OfferState = 'open' | 'closed';

export interface OfferView {
  ref: string;
  op: OfferOp;
  expiresAtMs: number;
  done: boolean;
}

export const OFFER_ACCEPT_TEXT = '좋아요';
export const OFFER_DECLINE_TEXT = '아니요';
export const OFFER_HINT_TEXT = '다른 시각은 입력창에 말로 알려 주세요.';

const OFFER_REF = /^o[a-z2-7]{5}$/;
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[Zz]|[+-]\d{2}:\d{2})$/;

const OFFER_OPS = new Set<OfferOp>(['create', 'update', 'pause', 'cancel']);

const OFFER_LABELS: Record<OfferOp, string> = {
  create: '알림 제안',
  update: '알림 바꾸기 제안',
  pause: '알림 끄기 제안',
  cancel: '알림 없애기 제안',
};

/** 제안 종류별 카드 윗줄 이름 */
export function offerHeaderLabel(op: OfferOp): string {
  return OFFER_LABELS[op];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseIsoMs(iso: unknown): number | null {
  if (typeof iso !== 'string' || !ISO_DATETIME.test(iso)) return null;
  const frac = /\.(\d+)/.exec(iso);
  const base = Date.parse(iso.replace(/\.\d+/, ''));
  if (!Number.isFinite(base)) return null;
  return base + (frac ? Number(`0.${frac[1]}`) * 1000 : 0);
}

/**
 * messages.card.offer에서 화면에 필요한 최소 정보만 꺼낸다(D-492).
 * ref가 /^o[a-z2-7]{5}$/이고 expires_at이 읽히는 ISO일 때만 돌려주며, 그 밖은 null이다.
 * routine 안쪽 값과 user_id 등 알 수 없는 칸은 읽지 않는다.
 */
export function offerView(card: unknown, now: number = Date.now()): OfferView | null {
  if (!isPlainObject(card)) return null;
  const o = card.offer;
  if (!isPlainObject(o)) return null;
  if (typeof o.ref !== 'string' || !OFFER_REF.test(o.ref)) return null;

  let op: OfferOp;
  if (o.op === undefined || o.op === null) {
    op = 'create';
  } else if (typeof o.op === 'string' && OFFER_OPS.has(o.op as OfferOp)) {
    op = o.op as OfferOp;
  } else {
    return null;
  }

  const expiresAtMs = parseIsoMs(o.expires_at);
  if (expiresAtMs === null) return null;

  const hasDoneAt = typeof o.done_at === 'string' && o.done_at.trim().length > 0;
  const done = hasDoneAt || now >= expiresAtMs;

  return { ref: o.ref, op, expiresAtMs, done };
}
