import {
  ACCOUNT_SITES,
  type AccountSite,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { BTN_CONNECT, BTN_CONNECTING } from './accountsCopy';

export const BTN_FIND_ACCOUNT = '아이디·비밀번호 찾기 ↗';
export const FIND_ACCOUNT_A11Y_LABEL = '아이디·비밀번호 찾기, 외부 브라우저로 열기';
export const CONNECT_HINT_INCOMPLETE = '아이디와 비밀번호를 입력하면 누를 수 있어요';
export const CONNECT_HINT_RETRY = '오류를 확인하고 다시 시도할 수 있어요';

export interface ConnectFormStateInput {
  valid: boolean;
  saving: boolean;
  error?: string | null;
}

export interface ConnectButtonState {
  label: string;
  disabled: boolean;
  busy: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

export interface ConnectFormView {
  button: ConnectButtonState;
  errorText: string | null;
}

/** 연결 폼의 주 단추 상태(label·disabled·busy)·접근성 글·오류 문구를 계산한다. */
export function connectFormState(input: ConnectFormStateInput): ConnectFormView {
  const errorText =
    typeof input.error === 'string' && input.error.trim().length > 0 ? input.error : null;

  if (input.saving) {
    return {
      button: {
        label: BTN_CONNECTING,
        disabled: true,
        busy: true,
        accessibilityLabel: BTN_CONNECTING,
      },
      errorText,
    };
  }

  if (!input.valid) {
    return {
      button: {
        label: BTN_CONNECT,
        disabled: true,
        busy: false,
        accessibilityLabel: BTN_CONNECT,
        accessibilityHint: CONNECT_HINT_INCOMPLETE,
      },
      errorText,
    };
  }

  return {
    button: {
      label: BTN_CONNECT,
      disabled: false,
      busy: false,
      accessibilityLabel: BTN_CONNECT,
      accessibilityHint: errorText ? CONNECT_HINT_RETRY : undefined,
    },
    errorText,
  };
}

/** https 주소만 외부 브라우저 링크로 허용한다. 비어 있거나 https가 아니면 null. */
export function safeFindUrl(url?: string | null): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.length === 0 || /\s/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname.length === 0) return null;
    return trimmed;
  } catch {
    return null;
  }
}

/** 사이트에 로그인 서비스 이름이 있으면 '<이름> 아이디', 없으면 '아이디'. */
export function siteUsernamePlaceholder(site: AccountSiteKey): string {
  const info: AccountSite = ACCOUNT_SITES[site];
  return info.loginName ? `${info.loginName} 아이디` : '아이디';
}

/** 명시된 findUrl가 있으면 그것을 쓰고, 없으면 사이트 기본 findUrl를 쓴다. */
export function resolveSiteFindUrl(site: AccountSiteKey, findUrl?: string): string | null {
  const info: AccountSite = ACCOUNT_SITES[site];
  const raw = findUrl !== undefined ? findUrl : info.findUrl;
  return safeFindUrl(raw);
}
