import {
  ACCOUNT_SITES,
  siteKeySchema,
  type AccountSite,
  type AccountSiteKey,
} from '../../../../../../packages/shared/src/account-sites';
import type { SchoolLoginCardVariant } from '../../../../../../packages/shared/src/schema/school-login-card';
import { BTN_CONNECT, BTN_CONNECTING } from '../../accounts/accountsCopy';
import { safeFindUrl } from '../../accounts/connectFormModel';
import type { SchoolLoginState } from '../liveModel';

export const LATER_LABEL = '나중에';
export const FIX_CONNECT_LABEL = '바꾸고 이어 하기';
export const FORGOT_LABEL = '비밀번호를 잊었어요 ↗';
export const OPEN_ACCOUNTS_LABEL = '연결된 계정 보기 ›';
export const RESTORE_LABEL = '연결된 계정에서 복구하기';
export const FIX_ITEM_NOTE = '지금 저장된 계정으로는 자동 로그인할 수 없어요. 다시 넣어 주세요.';
export const NEW_PASSWORD_LABEL = '새 비밀번호';

/** 보안 줄을 눌렀을 때 펼치는 짧은 설명 */
export const LOCK_EXPLAIN =
  '아이디와 비밀번호는 이 휴대폰에서 암호화한 뒤 금고에만 저장돼요. Labre는 내용을 볼 수 없고, 맡긴 일을 할 때 이 사이트 로그인에만 써요.';

const LOCK_DEFAULT = '휴대폰에서 암호화돼 Labre도 못 봐요';
const LOCK_TAIL = 'Labre도 못 봐요';

export interface SchoolLoginCardViewInput {
  /** 목록 사이트 키 또는 custom. 모르는 값이 와도 던지지 않는다 */
  site: string;
  /** site가 custom일 때의 https origin */
  origin?: string;
  variant: SchoolLoginCardVariant;
  /** fix_password 머리에 보일 아이디 힌트(D-606 getIdHints 값) */
  hint?: string;
  by?: 'student';
  state: SchoolLoginState;
  valid: boolean;
  saving?: boolean;
  hasOnConnect: boolean;
  hasOnLater: boolean;
  error?: string | null;
}

export type SchoolLoginCardView =
  | {
      collapsed: false;
      /** SiteIcon에 넘길 사이트(목록 밖이면 custom) */
      iconSite: AccountSiteKey | 'custom';
      /** custom 아이콘의 첫 글자를 뽑을 글 */
      iconLabel: string;
      title: string;
      subtitle: string;
      /** fix_item일 때만 있는 설명 한 줄 */
      description: string | null;
      /** fix_password: 새 비밀번호 한 칸만 */
      passwordOnly: boolean;
      /** fix_password에서 사이트가 공식 주소를 가졌을 때만 */
      forgotUrl: string | null;
      connectLabel: string;
      laterLabel: string;
      lockNote: string;
      connectDisabled: boolean;
      laterDisabled: boolean;
      error: string | null;
    }
  | {
      collapsed: true;
      state: 'done';
      title: string;
      action: string;
    }
  | {
      collapsed: true;
      state: 'dismissed' | 'expired' | 'superseded';
      line: string;
    };

/** 직접 넣은 주소의 표시용 도메인: https:// 와 앞의 www. 를 뗀다 */
export function displayDomain(origin: string): string {
  return origin.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
}

interface SiteFacts {
  iconSite: AccountSiteKey | 'custom';
  iconLabel: string;
  /** 제목에 쓰는 이름 */
  name: string;
  domain: string;
  loginName?: string;
  lockNote: string;
  forgotUrl: string | null;
}

const isListKey = (site: string): site is AccountSiteKey =>
  (siteKeySchema.options as readonly string[]).includes(site);

function siteFacts(site: string, origin: string | undefined): SiteFacts {
  if (isListKey(site)) {
    const info: AccountSite = ACCOUNT_SITES[site];
    const host = displayDomain(info.origin);
    return {
      iconSite: site,
      iconLabel: info.label,
      name: info.label,
      domain: info.domain,
      ...(info.loginName !== undefined ? { loginName: info.loginName } : {}),
      // 학교는 로그인 서비스 이름 대신 암호화 문구, 그 밖의 목록 사이트는 로그인 host를 밝힌다
      lockNote: site === 'hanyang' ? LOCK_DEFAULT : `${host} 로그인에만 써요 · ${LOCK_TAIL}`,
      forgotUrl: safeFindUrl(info.forgotUrl),
    };
  }
  if (site === 'custom' && origin) {
    const domain = displayDomain(origin);
    return {
      iconSite: 'custom',
      iconLabel: domain,
      name: domain,
      domain,
      lockNote: `${origin} 에서만 써요 · ${LOCK_TAIL}`,
      forgotUrl: null,
    };
  }
  // 모르는 키(앞으로 더해질 사이트 등)도 던지지 않고 일반 글로 둔다
  return {
    iconSite: 'custom',
    iconLabel: '',
    name: '계정',
    domain: '',
    lockNote: LOCK_DEFAULT,
    forgotUrl: null,
  };
}

/** 대화 안 계정 연결 카드의 표시 상태·문구·버튼 활성 여부를 계산한다(순수 함수, 금고 미접근) */
export function schoolLoginCardView(input: SchoolLoginCardViewInput): SchoolLoginCardView {
  const facts = siteFacts(input.site, input.origin);
  if (input.state === 'done') {
    return {
      collapsed: true,
      state: 'done',
      title: `${facts.name} 연결됨`,
      action: OPEN_ACCOUNTS_LABEL,
    };
  }
  if (input.state === 'dismissed') {
    return {
      collapsed: true,
      state: 'dismissed',
      line: '나중에 연결하기로 했어요.',
    };
  }
  if (input.state === 'expired') {
    return {
      collapsed: true,
      state: 'expired',
      line: '연결 시간이 지났어요. 로그인 연결을 이어서 다시 만들어 볼게요.',
    };
  }
  if (input.state === 'superseded') {
    return {
      collapsed: true,
      state: 'superseded',
      line: '아래 새 카드에서 연결해 주세요.',
    };
  }
  const saving = Boolean(input.saving);
  const error = input.error && input.error.trim().length > 0 ? input.error : null;
  const fixPassword = input.variant === 'fix_password';
  const hint = input.hint?.trim();
  const subtitle = fixPassword
    ? [facts.domain, hint].filter((s): s is string => Boolean(s)).join(' · ')
    : [facts.domain, facts.loginName ? `${facts.loginName} 아이디` : '']
        .filter(Boolean)
        .join(' · ');
  return {
    collapsed: false,
    iconSite: facts.iconSite,
    iconLabel: facts.iconLabel,
    title: fixPassword ? `${facts.name} 새 비밀번호` : `${facts.name} 연결`,
    subtitle,
    description: input.variant === 'fix_item' ? FIX_ITEM_NOTE : null,
    passwordOnly: fixPassword,
    forgotUrl: fixPassword ? facts.forgotUrl : null,
    connectLabel: saving ? BTN_CONNECTING : fixPassword ? FIX_CONNECT_LABEL : BTN_CONNECT,
    laterLabel: LATER_LABEL,
    lockNote: facts.lockNote,
    connectDisabled: !input.hasOnConnect || !input.valid || saving,
    laterDisabled: !input.hasOnLater || saving,
    error,
  };
}
