// QA 빌드(EXPO_PUBLIC_QA=1) 전용 장면 읽기·가짜 데이터(D-612·D-613·D-614·D-615).
// 일반 번들에는 들어가지 않는다: route 파일(app/(tabs)/settings/vault.tsx)이 정적 분기로만 require한다.
// 가짜 아이디 힌트(ja••••24 등)만 쓰고 실제 계정 값·서버 주소는 없다.
import {
  ACCOUNT_SITES,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { detailView, type DetailView } from './accountDetailModel';
import type { AccountItemInput } from './accountStatus';
import {
  listView,
  sitePickerRows,
  type ListInput,
  type ListView,
  type PickerCategory,
  type SitePickerRow,
} from './accountsListModel';
import { addressViewState, type AddressViewState } from './addressScreenModel';

export const QA_LIST_SCENES = [
  'list-empty',
  'list-empty-keyboard',
  'list-saving',
  'list-one',
  'list-four',
  'list-stopped',
  'list-recovery-missing',
] as const;

export const QA_DETAIL_SCENES = [
  'detail-school',
  'detail-site-form',
  'detail-locked',
  'detail-off',
  'detail-check',
  'detail-custom',
] as const;

export const QA_SITES_SCENES = ['sites', 'sites-search'] as const;

export const QA_ADDRESS_SCENES = [
  'address-empty',
  'address-preview',
  'address-listed',
  'address-http',
] as const;

export const QA_SHEET_SCENES = [
  'sheet-recovery',
  'sheet-password',
  'sheet-stop',
  'sheet-delete',
  'sheet-restore',
  'sheet-restore-lost',
] as const;

export const QA_ACCOUNTS_SCENES = [
  ...QA_LIST_SCENES,
  ...QA_DETAIL_SCENES,
  ...QA_SITES_SCENES,
  ...QA_ADDRESS_SCENES,
  ...QA_SHEET_SCENES,
] as const;

export type QaListScene = (typeof QA_LIST_SCENES)[number];
export type QaDetailScene = (typeof QA_DETAIL_SCENES)[number];
export type QaSitesScene = (typeof QA_SITES_SCENES)[number];
export type QaAddressScene = (typeof QA_ADDRESS_SCENES)[number];
export type QaSheetScene = (typeof QA_SHEET_SCENES)[number];
export type QaAccountsScene = (typeof QA_ACCOUNTS_SCENES)[number];

type Get = (key: string) => unknown;

/** launch arg `-qaAccounts <이름>`을 읽는다. 정의된 장면이 아니면 null. */
export function readQaAccountsScene(get: Get): QaAccountsScene | null {
  const value = get('qaAccounts');
  if (typeof value !== 'string') return null;
  return (QA_ACCOUNTS_SCENES as readonly string[]).includes(value)
    ? (value as QaAccountsScene)
    : null;
}

export interface QaListSceneData {
  screen: 'list';
  view: ListView;
  toast?: string;
  saving: boolean;
  valid: boolean;
  autoFocusPassword: boolean;
}

export interface QaDetailSceneData {
  screen: 'detail';
  view: DetailView;
  siteKey: AccountSiteKey | 'custom';
  toast?: string;
  saving: boolean;
  valid: boolean;
  forgotUrl?: string;
}

export interface QaSitesSceneData {
  screen: 'sites';
  rows: SitePickerRow[];
  category: PickerCategory;
  query: string;
}

export interface QaAddressSceneData {
  screen: 'address';
  input: string;
  addressState: AddressViewState;
  saving: boolean;
  valid: boolean;
}

export type QaSheetOverlay =
  | { kind: 'recovery'; code: string }
  | {
      kind: 'password';
      siteKey: AccountSiteKey | 'custom';
      siteName: string;
      hint?: string;
      saving: boolean;
      valid: boolean;
    }
  | { kind: 'stop'; busy: boolean }
  | {
      kind: 'delete';
      siteKey: AccountSiteKey | 'custom';
      siteName: string;
      busy: boolean;
    }
  | { kind: 'restore'; saving: boolean; valid: boolean; lostOpen: boolean };

export interface QaSheetSceneData {
  screen: 'sheet';
  backdrop: QaListSceneData | QaDetailSceneData;
  sheet: QaSheetOverlay;
}

export type QaAccountsSceneData =
  QaListSceneData | QaDetailSceneData | QaSitesSceneData | QaAddressSceneData | QaSheetSceneData;

// 고정 시각: 서울 2026-12-08 14:30.
const QA_NOW = Date.parse('2026-12-08T05:30:00Z');
const QA_FUTURE = '2027-01-07T05:30:00Z';
const QA_STOPPED_AT = '2026-12-08T00:05:00Z'; // 서울 12월 8일 09:05
const QA_TODAY_0912 = '2026-12-08T00:12:00Z'; // 서울 12월 8일 09:12

const HY_ORIGIN = ACCOUNT_SITES.hanyang.origin;
const NAVER_ORIGIN = ACCOUNT_SITES.naver.origin;
const GOOGLE_ORIGIN = ACCOUNT_SITES.google.origin;
const CUSTOM_ORIGIN = 'https://portal.example.kr';
const DBPIA_ORIGIN = 'https://dbpia.co.kr';
const QA_PREVIEW_LINK = 'https://www.dbpia.co.kr/member/login?ret=%2Fpd';
const QA_LISTED_LINK = 'https://nid.naver.com/path';
const QA_HTTP_LINK = 'http://example.com';
const QA_FAKE_RECOVERY_CODE = 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH';

function fakeItem(
  id: string,
  label: string,
  origin: string,
  over: Partial<AccountItemInput> = {},
): AccountItemInput {
  return {
    id,
    label,
    origins: [origin],
    policy: 'auto',
    generation: 1,
    grantExpiresAt: QA_FUTURE,
    locked: false,
    ...over,
  };
}

function buildInput(items: AccountItemInput[], over: Partial<ListInput> = {}): ListInput {
  return {
    items,
    hints: {},
    stoppedAt: null,
    recoveryUnacked: false,
    log: [],
    nowMs: QA_NOW,
    ...over,
  };
}

/** 장면 이름에 맞는 가짜 목록·상세·사이트 고르기·주소 넣기·시트 상태(실제 값·네트워크 호출 없음)를 만든다. */
export function qaAccountsSceneData(scene: QaListScene): QaListSceneData;
export function qaAccountsSceneData(scene: QaDetailScene): QaDetailSceneData;
export function qaAccountsSceneData(scene: QaSitesScene): QaSitesSceneData;
export function qaAccountsSceneData(scene: QaAddressScene): QaAddressSceneData;
export function qaAccountsSceneData(scene: QaSheetScene): QaSheetSceneData;
export function qaAccountsSceneData(scene: QaAccountsScene): QaAccountsSceneData;
export function qaAccountsSceneData(scene: QaAccountsScene): QaAccountsSceneData {
  switch (scene) {
    case 'list-empty':
      return {
        screen: 'list',
        view: listView(buildInput([])),
        saving: false,
        valid: false,
        autoFocusPassword: false,
      };
    case 'list-empty-keyboard':
      return {
        screen: 'list',
        view: listView(buildInput([])),
        saving: false,
        valid: false,
        autoFocusPassword: true,
      };
    case 'list-saving':
      return {
        screen: 'list',
        view: listView(buildInput([])),
        saving: true,
        valid: true,
        autoFocusPassword: false,
      };
    case 'list-one':
      return {
        screen: 'list',
        view: listView(
          buildInput([fakeItem('qa-hy', '한양대 계정', HY_ORIGIN)], {
            hints: { 'qa-hy': 'ja••••24' },
          }),
        ),
        toast: '한양대 계정을 연결했어요',
        saving: false,
        valid: false,
        autoFocusPassword: false,
      };
    case 'list-four':
      return {
        screen: 'list',
        view: listView(
          buildInput(
            [
              fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
              fakeItem('qa-naver', '네이버', NAVER_ORIGIN, { locked: true }),
              fakeItem('qa-google', '구글', GOOGLE_ORIGIN, { grantExpiresAt: undefined }),
              fakeItem('qa-custom', 'portal.example.kr', CUSTOM_ORIGIN, {
                policy: 'ask',
                grantExpiresAt: undefined,
              }),
            ],
            {
              hints: {
                'qa-hy': 'ja••••24',
                'qa-naver': 'ja••••24',
                'qa-google': 'ja••••24',
                'qa-custom': 'stud••26',
              },
              log: [
                { at: '2026-12-08T01:10:00Z', label: '한양대 계정' },
                { at: '2026-12-08T02:20:00Z', label: '한양대 계정' },
                { at: '2026-12-08T03:05:00Z', label: '네이버' },
              ],
            },
          ),
        ),
        saving: false,
        valid: false,
        autoFocusPassword: false,
      };
    case 'list-stopped':
      return {
        screen: 'list',
        view: listView(
          buildInput(
            [
              fakeItem('qa-hy', '한양대 계정', HY_ORIGIN, {
                policy: 'ask',
                grantExpiresAt: undefined,
              }),
              fakeItem('qa-naver', '네이버', NAVER_ORIGIN, {
                policy: 'ask',
                grantExpiresAt: undefined,
              }),
              fakeItem('qa-google', '구글', GOOGLE_ORIGIN, {
                policy: 'ask',
                grantExpiresAt: undefined,
              }),
            ],
            {
              hints: {
                'qa-hy': 'ja••••24',
                'qa-naver': 'ja••••24',
                'qa-google': 'ja••••24',
              },
              stoppedAt: QA_STOPPED_AT,
            },
          ),
        ),
        saving: false,
        valid: false,
        autoFocusPassword: false,
      };
    case 'list-recovery-missing':
      return {
        screen: 'list',
        view: listView(
          buildInput(
            [
              fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
              fakeItem('qa-naver', '네이버', NAVER_ORIGIN),
            ],
            {
              hints: {
                'qa-hy': 'ja••••24',
                'qa-naver': 'ja••••24',
              },
              recoveryUnacked: true,
            },
          ),
        ),
        saving: false,
        valid: false,
        autoFocusPassword: false,
      };
    case 'detail-school':
      return {
        screen: 'detail',
        siteKey: 'hanyang',
        view: detailView({
          item: fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
          siteKey: 'hanyang',
          hint: 'ja••••24',
          lastUsedAt: QA_TODAY_0912,
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'detail-site-form':
      return {
        screen: 'detail',
        siteKey: 'naver',
        view: detailView({
          item: null,
          siteKey: 'naver',
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'detail-locked':
      return {
        screen: 'detail',
        siteKey: 'naver',
        view: detailView({
          item: fakeItem('qa-naver', '네이버', NAVER_ORIGIN, { locked: true }),
          siteKey: 'naver',
          hint: 'ja••••24',
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'detail-off':
      return {
        screen: 'detail',
        siteKey: 'naver',
        view: detailView({
          item: fakeItem('qa-naver', '네이버', NAVER_ORIGIN, {
            policy: 'ask',
            grantExpiresAt: undefined,
          }),
          siteKey: 'naver',
          hint: 'ja••••24',
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'detail-check':
      return {
        screen: 'detail',
        siteKey: 'google',
        view: detailView({
          item: fakeItem('qa-google', '구글', GOOGLE_ORIGIN, { grantExpiresAt: undefined }),
          siteKey: 'google',
          hint: 'ja••••24',
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'detail-custom':
      return {
        screen: 'detail',
        siteKey: 'custom',
        view: detailView({
          item: fakeItem('qa-dbpia', 'dbpia.co.kr', DBPIA_ORIGIN),
          siteKey: null,
          hint: 'stud••26',
          lastUsedAt: QA_TODAY_0912,
          nowMs: QA_NOW,
        }),
        saving: false,
        valid: false,
      };
    case 'sites':
      return {
        screen: 'sites',
        category: 'all',
        query: '',
        rows: sitePickerRows([], '', 'all'),
      };
    case 'sites-search':
      return {
        screen: 'sites',
        category: 'all',
        query: 'nav',
        rows: sitePickerRows([], 'nav', 'all'),
      };
    case 'address-empty':
      return {
        screen: 'address',
        input: '',
        addressState: addressViewState(''),
        saving: false,
        valid: false,
      };
    case 'address-preview':
      return {
        screen: 'address',
        input: QA_PREVIEW_LINK,
        addressState: addressViewState(QA_PREVIEW_LINK),
        saving: false,
        valid: false,
      };
    case 'address-listed':
      return {
        screen: 'address',
        input: QA_LISTED_LINK,
        addressState: addressViewState(QA_LISTED_LINK),
        saving: false,
        valid: false,
      };
    case 'address-http':
      return {
        screen: 'address',
        input: QA_HTTP_LINK,
        addressState: addressViewState(QA_HTTP_LINK),
        saving: false,
        valid: false,
      };
    case 'sheet-recovery': {
      const list = qaAccountsSceneData('list-one');
      return {
        screen: 'sheet',
        backdrop: { ...list, toast: undefined },
        sheet: { kind: 'recovery', code: QA_FAKE_RECOVERY_CODE },
      };
    }
    case 'sheet-password':
      return {
        screen: 'sheet',
        backdrop: qaAccountsSceneData('detail-school'),
        sheet: {
          kind: 'password',
          siteKey: 'hanyang',
          siteName: ACCOUNT_SITES.hanyang.label,
          hint: 'ja••••24',
          saving: false,
          valid: false,
        },
      };
    case 'sheet-stop':
      return {
        screen: 'sheet',
        backdrop: qaAccountsSceneData('list-four'),
        sheet: { kind: 'stop', busy: false },
      };
    case 'sheet-delete':
      return {
        screen: 'sheet',
        backdrop: qaAccountsSceneData('detail-school'),
        sheet: {
          kind: 'delete',
          siteKey: 'hanyang',
          siteName: ACCOUNT_SITES.hanyang.label,
          busy: false,
        },
      };
    case 'sheet-restore':
      return {
        screen: 'sheet',
        backdrop: qaAccountsSceneData('list-empty'),
        sheet: { kind: 'restore', saving: false, valid: false, lostOpen: false },
      };
    case 'sheet-restore-lost':
      return {
        screen: 'sheet',
        backdrop: qaAccountsSceneData('list-empty'),
        sheet: { kind: 'restore', saving: false, valid: false, lostOpen: true },
      };
  }
}
