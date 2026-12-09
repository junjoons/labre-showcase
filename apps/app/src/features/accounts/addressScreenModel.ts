// 주소로 넣기 화면(시안 C6)의 순수 상태·문구 모델(D-614).
// 주소 판정은 D-607(originFromPastedLink)만 부르고 여기서 다시 판정하지 않는다.
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { loginInputMessage, originFromPastedLink } from '../vault/loginInput';

export type AddressViewState =
  | { kind: 'empty' }
  | {
      kind: 'preview';
      origin: string;
      displayDomain: string;
      trimmed: boolean;
      listedSite?: AccountSiteKey;
    }
  | { kind: 'error'; message: string };

export const ADDRESS_SUBTITLE = '로그인하는 페이지 주소를 붙여 넣으세요';
export const ADDRESS_LABEL = '주소';
export const ADDRESS_TRIMMED_NOTE = '뒤쪽 경로는 떼어 냈어요';
export const ADDRESS_LISTED_NOTE = '목록에 있는 사이트예요';
export const BTN_OPEN_LISTED = '목록에서 열기';
export const ADDRESS_FINE_NOTE =
  'http로 시작하는 주소는 넣을 수 없어요. 이름은 연결한 뒤 상세에서 바꿀 수 있어요.';

export const ADDRESS_METRICS = {
  labelTop: 18,
  previewRadius: 16,
  previewPadY: 12,
  previewPadX: 14,
  previewDomainLineHeight: 25,
  fieldsTop: 18,
  buttonTop: 14,
  compactHeightLimit: 700,
} as const;

/** 미리보기 카드 아래의 origin 안내 한 줄(도메인이 아니라 origin 전체). */
export function addressOriginLine(origin: string): string {
  return `${origin} 에서만 써요`;
}

/** 붙여 넣은 글에서 D-607 결과를 그대로 화면 상태로 옮긴다. */
export function addressViewState(input: string): AddressViewState {
  const result = originFromPastedLink(input);
  if (!result.ok) {
    if (result.error === 'link_missing') return { kind: 'empty' };
    return { kind: 'error', message: loginInputMessage(result.error) };
  }
  return {
    kind: 'preview',
    origin: result.origin,
    displayDomain: result.displayDomain,
    trimmed: result.trimmed,
    ...(result.site ? { listedSite: result.site } : {}),
  };
}
