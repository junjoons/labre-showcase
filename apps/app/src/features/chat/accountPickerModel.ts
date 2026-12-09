// 사이트 고르기 시트의 순수 모델(D-623, 시안 E7). 그림은 AccountPickerSheet.tsx.
// 주소 판정은 D-607(originFromPastedLink)을 addressViewState로 한 번 거친 결과만 쓰고 여기서 다시 판정하지 않는다.
import {
  ACCOUNT_SITES,
  siteKeySchema,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { ROW_ADDRESS, ROW_ADDRESS_SUB } from '../accounts/accountsCopy';
import { shortSiteTasks } from '../accounts/accountsListModel';
import { addressViewState, type AddressViewState } from '../accounts/addressScreenModel';

export const PICKER_TITLE = '어느 계정을 연결할까요?';
export const PICKER_DESC = '고르면 대화에 칸이 열려요. 넣은 내용은 대화에 남지 않아요.';
export const PICKER_ADDRESS_DESC = '로그인하는 페이지 주소를 붙여 넣으세요';
export const PICKER_OPEN_CARD = '대화에 칸 열기';
export const PICKER_BACK = '목록으로';
export const PICKER_CONNECTED_TAG = '연결됨';
export { ROW_ADDRESS as PICKER_ADDRESS_ROW, ROW_ADDRESS_SUB as PICKER_ADDRESS_ROW_SUB };

/** 위로 알리는 값. 카드를 대화에 올리는 쓰기는 D-624가 한다. */
export type AccountCardTarget =
  { kind: 'site'; site: AccountSiteKey } | { kind: 'custom'; origin: string };

export interface PickerRow {
  siteKey: AccountSiteKey;
  name: string;
  /** 맡길 수 있는 일 한 줄 */
  sub: string;
  connected: boolean;
  /** 연결된 사이트는 누를 수 없다 */
  pressable: boolean;
  /** 줄 하나의 접근성 글: '<이름>, 연결됨' 또는 '<이름>, 연결하기' */
  a11yLabel: string;
}

/** 목록 사이트 줄. 한양대가 맨 위, 나머지는 목록 순서. */
export function pickerRows(connectedSiteKeys: readonly AccountSiteKey[]): PickerRow[] {
  const keys = ['hanyang' as const, ...siteKeySchema.options.filter((k) => k !== 'hanyang')];
  return keys.map((siteKey) => {
    const name = ACCOUNT_SITES[siteKey].label;
    const connected = connectedSiteKeys.includes(siteKey);
    return {
      siteKey,
      name,
      sub: shortSiteTasks(siteKey),
      connected,
      pressable: !connected,
      a11yLabel: `${name}, ${connected ? '연결됨' : '연결하기'}`,
    };
  });
}

/** '목록에 없는 사이트' 줄의 접근성 글 */
export const PICKER_ADDRESS_A11Y = `${ROW_ADDRESS}, ${ROW_ADDRESS_SUB}`;

/**
 * 대화 화면이 이미 읽는 값에서 연결된 목록 사이트 키만 뽑는다.
 * connectedSites(D-621 connectedSitesOf)는 목록 사이트 키와 직접 넣은 주소(origin)가 섞여 있고 한양대는 빠져 있다.
 * 한양대는 schoolConnected(올바른 항목으로 연결됨)가 따로 알려 준다.
 */
export function connectedSiteKeysOf(
  connectedSites: readonly string[] | undefined,
  schoolConnected: boolean,
): AccountSiteKey[] {
  const keys = new Set<AccountSiteKey>();
  if (schoolConnected) keys.add('hanyang');
  for (const s of connectedSites ?? []) {
    if ((siteKeySchema.options as readonly string[]).includes(s)) keys.add(s as AccountSiteKey);
  }
  return [...keys];
}

export type PickerAddressState =
  | { kind: 'empty' }
  | { kind: 'error'; message: string }
  | {
      kind: 'preview';
      origin: string;
      displayDomain: string;
      trimmed: boolean;
      listedSite?: AccountSiteKey;
      target: AccountCardTarget;
    };

/** 주소 칸 글을 시트 상태로. 목록 사이트와 같은 주소는 그 목록 사이트 target(custom이 아님). */
export function pickerAddressState(input: string): PickerAddressState {
  const view: AddressViewState = addressViewState(input);
  if (view.kind !== 'preview') return view;
  return {
    ...view,
    target: view.listedSite
      ? { kind: 'site', site: view.listedSite }
      : { kind: 'custom', origin: view.origin },
  };
}

/** '대화에 칸 열기'는 미리보기가 정상일 때만 켜진다. 누르면 알릴 target을 돌려준다. */
export function pickerOpenTarget(state: PickerAddressState): AccountCardTarget | null {
  return state.kind === 'preview' ? state.target : null;
}
