// 학생이 + 메뉴에서 부른 계정 연결 카드를 대화에 올린다(D-624, 금고 다시 설계 결정 6).
// 카드 주소는 코드 목록 사이트이거나 D-607 originFromPastedLink를 거친 https origin뿐이다.
// 행 body는 사이트별 고정 글이라 주소·도메인이 모델 입력(대화 body)으로 가지 않는다.
import { siteKeySchema } from '../../../../../packages/shared/src/account-sites';
import {
  schoolLoginCardSchema,
  type SchoolLoginCard,
} from '../../../../../packages/shared/src/schema/school-login-card';
import { schoolLoginCardBody } from '../../../../../packages/shared/src/templates/school-login';
import { loginInputMessage, originFromPastedLink } from '../vault/loginInput';
import type { AccountCardTarget } from './accountPickerModel';
import type { LiveItem } from './liveModel';

const CARD_TTL_MS = 24 * 60 * 60 * 1000;

export type AccountCallCode = 'invalid_target' | 'already_connected' | 'write_failed';
export type AccountCallResult =
  /** reused: 같은 사이트의 열린 카드가 이미 있어 새로 쓰지 않았다 */
  { ok: true; cardId: string; reused: boolean } | { ok: false; code: AccountCallCode };

export interface AccountCallDeps {
  /** 지금 대화 항목(buildLive 결과). 열린 카드는 여기서 state 'active'인 school_login이다 */
  items: readonly LiveItem[];
  /** 이미 연결된 사이트: 목록 사이트 키와 직접 넣은 주소의 origin */
  connected: readonly string[];
  /** 제공자 postAccountLoginCard */
  post: (card: SchoolLoginCard, body: string) => Promise<void>;
  now?: () => number;
  newId?: () => string;
}

type Checked = { site: SchoolLoginCard['site']; origin?: string };

/** target을 목록 키 또는 검사를 거친 custom origin으로. 통과 못 하면 null */
function checkTarget(target: unknown): Checked | null {
  if (typeof target !== 'object' || target === null) return null;
  const t = target as { kind?: unknown; site?: unknown; origin?: unknown };
  if (t.kind === 'site') {
    const site = siteKeySchema.safeParse(t.site);
    return site.success ? { site: site.data } : null;
  }
  if (t.kind === 'custom') {
    if (typeof t.origin !== 'string') return null;
    const link = originFromPastedLink(t.origin);
    // 다듬어진 값(경로 뗌, 대소문자, :443)이 아니라 정확히 같은 origin만 받는다.
    if (!link.ok || link.origin !== t.origin) return null;
    return link.site ? { site: link.site } : { site: 'custom', origin: link.origin };
  }
  return null;
}

const siteKeyOf = (c: Checked): string => (c.site === 'custom' ? c.origin! : c.site);

export async function callAccountCard(
  target: AccountCardTarget,
  deps: AccountCallDeps,
): Promise<AccountCallResult> {
  const checked = checkTarget(target);
  if (!checked) return { ok: false, code: 'invalid_target' };
  const key = siteKeyOf(checked);

  const open = deps.items.find(
    (i) =>
      i.kind === 'school_login' &&
      i.state === 'active' &&
      (i.site === 'custom' ? i.origin : i.site) === key,
  );
  if (open && open.kind === 'school_login') return { ok: true, cardId: open.cardId, reused: true };

  if (deps.connected.includes(key)) return { ok: false, code: 'already_connected' };

  const now = deps.now?.() ?? Date.now();
  const parsed = schoolLoginCardSchema.safeParse({
    type: 'school_login',
    site: checked.site,
    ...(checked.origin !== undefined ? { origin: checked.origin } : {}),
    card_id: (deps.newId ?? (() => crypto.randomUUID()))(),
    expires_at: new Date(now + CARD_TTL_MS).toISOString(),
    variant: 'connect',
    by: 'student',
  });
  if (!parsed.success) return { ok: false, code: 'invalid_target' };
  const card = parsed.data;

  try {
    await deps.post(card, schoolLoginCardBody(card.site));
  } catch {
    return { ok: false, code: 'write_failed' };
  }
  return { ok: true, cardId: card.card_id, reused: false };
}

/** 거절 안내 한 줄. 코드만 보고 고른다 */
export function accountCallMessage(code: AccountCallCode): string {
  switch (code) {
    case 'invalid_target':
      return loginInputMessage('link_invalid');
    case 'already_connected':
      return '이미 연결된 계정이에요';
    case 'write_failed':
      return '칸을 열지 못했어요. 다시 시도해 주세요.';
  }
}
