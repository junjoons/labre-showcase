import {
  ACCOUNT_SITES,
  accountSiteByOrigin,
  siteKeySchema,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { SPACE } from '../../theme/tokens';
import type { DetailView } from './accountDetailModel';
import { BTN_CONNECTING } from './accountsCopy';
import {
  connectFormState,
  safeFindUrl,
  type ConnectFormStateInput,
  type ConnectFormView,
} from './connectFormModel';

export const SECTION_LOGIN = '로그인';
export const SECTION_AUTO_LOGIN = '자동 로그인';
export const SECTION_EXAMPLES = '맡길 수 있는 일';

export const LABEL_ID = '아이디';
export const LABEL_PASSWORD = '비밀번호';
export const LABEL_NEW_PASSWORD = '새 비밀번호';

export const BTN_SAVE_AND_REENABLE = '바꾸고 다시 켜기';
export const BTN_FORGOT_PASSWORD = '비밀번호를 잊었어요 ↗';
export const FORGOT_PASSWORD_A11Y_LABEL = '비밀번호를 잊었어요, 외부 브라우저로 열기';

export const SECURITY_NOTE_BASE = '비밀번호는 이 휴대폰에서 암호화돼 Labre도 볼 수 없어요.';
export const SECURITY_NOTE_MORE = '자세히';

export const PASSWORD_HINT_INCOMPLETE = '새 비밀번호를 입력하면 누를 수 있어요';
export const PASSWORD_HINT_RETRY = '오류를 확인하고 다시 시도할 수 있어요';

/** 계정 상세 화면의 여백·크기 기준(theme 기존 토큰을 우선 쓰고 없는 값만 둔다). */
export const DETAIL_METRICS = {
  heroTop: 108,
  heroTopCompact: 70,
  compactHeightLimit: 700,
  headerHeight: 46,
  heroGap: SPACE.l,
  tasksTop: SPACE.l,
  tasksLineHeight: 25,
  statusTop: 10,
  statusIconSize: 17,
  statusGap: 6,
  bandIconSize: 22,
  passwordDotsFontSize: 24,
  passwordDotsLineHeight: 24,
  passwordDotsLetterSpacing: 1,
  deleteTop: 22,
  forgotButtonHeight: 38,
  exampleIconSize: 18,
} as const;

export type DetailSection =
  | 'hero'
  | 'tasks'
  | 'status'
  | 'passwordBand'
  | 'passwordForm'
  | 'connectForm'
  | 'login'
  | 'secureNote'
  | 'auto'
  | 'examples'
  | 'delete'
  | 'origin';

export type AutoLoginRowMode = 'hidden' | 'on' | 'off' | 'reenable';
export type StatusLineTone = 'accent' | 'secondary' | 'check';

/** 모드(연결 전·연결됨·비밀번호 확인·직접 주소)에 따라 상세 화면에 그릴 구역 순서를 돌려준다. */
export function sectionsFor(view: DetailView): DetailSection[] {
  if (view.mode === 'connect') {
    const out: DetailSection[] = ['hero'];
    if (view.tasks) out.push('tasks');
    out.push('connectForm', 'secureNote');
    if (view.examples.length > 0) out.push('examples');
    return out;
  }

  const out: DetailSection[] = ['hero'];
  if (view.passwordBand) {
    out.push('passwordBand', 'passwordForm', 'login', 'secureNote');
    if (view.examples.length > 0) out.push('examples');
    out.push('delete', 'origin');
    return out;
  }

  if (view.tasks) out.push('tasks');
  if (view.statusLine) out.push('status');
  out.push('login', 'secureNote', 'auto');
  if (view.examples.length > 0) out.push('examples');
  out.push('delete', 'origin');
  return out;
}

/** 자동 로그인 줄이 '켜짐(on)·꺼짐(off)·다시 켜기(reenable)·숨김(hidden)' 중 무엇을 그릴지 정한다. */
export function autoLoginRowMode(view: DetailView): AutoLoginRowMode {
  if (view.mode !== 'connected' || view.passwordBand) return 'hidden';
  if (view.autoLogin.needsReenable) return 'reenable';
  return view.autoLogin.on ? 'on' : 'off';
}

/** 연결 상태 줄의 강조 색을 정한다. 표시하지 않는 모드면 null. */
export function statusLineTone(view: DetailView): StatusLineTone | null {
  if (view.mode !== 'connected' || view.passwordBand || !view.statusLine) return null;
  if (view.status === 'ok') return 'accent';
  if (view.status === 'check') return 'check';
  return 'secondary';
}

/** 비밀번호 확인 모드의 '바꾸고 다시 켜기' 단추 활성 조건과 오류 문구를 계산한다. */
export function passwordFixButtonState(input: ConnectFormStateInput): ConnectFormView {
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
        label: BTN_SAVE_AND_REENABLE,
        disabled: true,
        busy: false,
        accessibilityLabel: BTN_SAVE_AND_REENABLE,
        accessibilityHint: PASSWORD_HINT_INCOMPLETE,
      },
      errorText,
    };
  }

  return {
    button: {
      label: BTN_SAVE_AND_REENABLE,
      disabled: false,
      busy: false,
      accessibilityLabel: BTN_SAVE_AND_REENABLE,
      accessibilityHint: errorText ? PASSWORD_HINT_RETRY : undefined,
    },
    errorText,
  };
}

/** 연결 전 모드의 '연결하기' 단추 활성 조건과 오류 문구를 계산한다. */
export function detailConnectButtonState(input: ConnectFormStateInput): ConnectFormView {
  return connectFormState(input);
}

/** 연결 전 모드의 보안 안내 한 줄(2단계 인증 안내가 있으면 이어 붙인다). */
export function connectSecurityNote(twoFactorNote?: string): string {
  const extra = twoFactorNote?.trim();
  // 둘째 문장은 새 줄: 한 줄로 이으면 '2'와 '단계'가 줄 끝에서 갈라진다(D-617 사진).
  return extra ? `${SECURITY_NOTE_BASE}\n${extra}` : SECURITY_NOTE_BASE;
}

/** 맡길 수 있는 일 예시 말을 큰따옴표로 감싼다. */
export function formatExampleSay(say: string): string {
  return `“${say}”`;
}

const LOGIN_HOST_SUFFIX = '에서만 써요';
const FOOTER_ORIGIN_RE = /^로그인 주소 (https:\/\/\S+) · /;

function originOfView(view: DetailView): string | null {
  if (view.mode === 'connect') {
    if (!view.loginHost.endsWith(LOGIN_HOST_SUFFIX)) return null;
    const host = view.loginHost.slice(0, -LOGIN_HOST_SUFFIX.length);
    return host.length > 0 ? `https://${host}` : null;
  }
  const m = FOOTER_ORIGIN_RE.exec(view.footer);
  return m?.[1] ?? null;
}

/** 상세 화면 view에서 아이콘·폼에 쓸 사이트 키를 찾는다. 목록에 없으면 'custom'. */
export function resolveDetailSiteKey(
  view: DetailView,
  explicit?: AccountSiteKey | 'custom',
): AccountSiteKey | 'custom' {
  if (explicit) return explicit;
  const origin = originOfView(view);
  if (origin) {
    const byOrigin = accountSiteByOrigin(origin);
    if (byOrigin) return byOrigin;
  }
  const byLabel = siteKeySchema.options.find(
    (k) => ACCOUNT_SITES[k].domain === view.domain && ACCOUNT_SITES[k].label === view.name,
  );
  return byLabel ?? 'custom';
}

/** '비밀번호를 잊었어요 ↗' 외부 링크를 https 주소로만 추린다. */
export function resolveForgotUrl(
  siteKey: AccountSiteKey | 'custom',
  forgotUrl?: string | null,
): string | null {
  if (forgotUrl !== undefined) return safeFindUrl(forgotUrl);
  if (siteKey === 'custom') return null;
  const site = ACCOUNT_SITES[siteKey] as { forgotUrl?: string };
  return safeFindUrl(site.forgotUrl);
}

/** 안전 영역과 ScreenHeader 아래에서 머리(dhero)가 위 108(SE 70)에 맞도록 스크롤 위 여백을 구한다. */
export function heroPaddingTop(insetsTop: number, isCompact: boolean): number {
  const target = isCompact ? DETAIL_METRICS.heroTopCompact : DETAIL_METRICS.heroTop;
  return Math.max(SPACE.xs, target - (insetsTop + DETAIL_METRICS.headerHeight));
}
