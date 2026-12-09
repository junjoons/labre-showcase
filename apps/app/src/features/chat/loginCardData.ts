// D-621 대화 안 계정 연결 카드가 금고 목록(키·Face ID 없음)에서 읽는 값과 결과 행 보내기. 값(아이디·비밀번호)은 여기에 없다.
import {
  ACCOUNT_SITES,
  accountSiteByOrigin,
  siteKeySchema,
} from '../../../../../packages/shared/src/account-sites';
import type {
  SchoolLoginCardSite,
  SchoolLoginResult,
} from '../../../../../packages/shared/src/schema/school-login-card';
import type { VaultItemRecord } from '../../data/vault';

/**
 * 이미 연결된 사이트: 목록 사이트는 키, 직접 넣은 주소는 origin 문자열.
 * 한양대는 올바른 항목(자동 사용)인지가 따로 필요해 옛 schoolAccount가 맡으므로 여기서 뺀다.
 */
export function connectedSitesOf(items: readonly Pick<VaultItemRecord, 'origins'>[]): string[] {
  const out = new Set<string>();
  for (const item of items) {
    for (const origin of item.origins) {
      const key = accountSiteByOrigin(origin);
      if (key === 'hanyang') continue;
      out.add(key ?? origin);
    }
  }
  return [...out];
}

/** 카드가 가리키는 로그인 주소(목록 사이트는 코드 목록의 origin, 직접 넣은 주소는 카드의 origin) */
export function cardOrigin(site: SchoolLoginCardSite, origin?: string): string | null {
  if (site === 'custom') return origin ?? null;
  return (siteKeySchema.options as readonly string[]).includes(site)
    ? ACCOUNT_SITES[site].origin
    : null;
}

/** 그 카드의 계정 항목(비밀번호만 고칠 때). 같은 주소를 가진 항목 하나, 없으면 null */
export function itemForCard<T extends Pick<VaultItemRecord, 'id' | 'origins'>>(
  items: readonly T[],
  site: SchoolLoginCardSite,
  origin?: string,
): T | null {
  const want = cardOrigin(site, origin);
  if (!want) return null;
  return items.find((i) => i.origins.includes(want)) ?? null;
}

/**
 * 결과 행 보내기. AI 동의가 없으면 기존 보내기와 같은 길로 /consent를 열고 보류했다가 동의한 뒤 한 번 보낸다.
 * (vault/useSchoolLoginSave의 createLoginResultSender와 같은 규칙에 사이트를 더했다. 결과 행의 고정 글이 사이트를 고른다)
 */
export function createLoginResultSender(deps: {
  needsConsent: () => boolean;
  openConsent: () => void;
  send: (cardId: string, result: SchoolLoginResult, site: SchoolLoginCardSite) => Promise<void>;
}) {
  const held = new Map<string, { result: SchoolLoginResult; site: SchoolLoginCardSite }>();
  return {
    async send(
      cardId: string,
      result: SchoolLoginResult,
      site: SchoolLoginCardSite = 'hanyang',
    ): Promise<void> {
      if (deps.needsConsent()) {
        held.set(cardId, { result, site });
        deps.openConsent();
        return;
      }
      await deps.send(cardId, result, site);
    },
    async release(): Promise<void> {
      if (held.size === 0 || deps.needsConsent()) return;
      const todo = [...held];
      held.clear();
      for (const [cardId, h] of todo) {
        await deps.send(cardId, h.result, h.site).catch(() => undefined);
      }
    },
  };
}
