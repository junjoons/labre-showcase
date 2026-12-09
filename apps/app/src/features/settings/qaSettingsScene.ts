// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(SettingsScreen이 정적 분기로 require).
// launch arg `-qaSettingsScroll 1`: 탭 없이 설정을 맨 아래까지 내린 상태를 연다.
// launch arg `-qaAccountsRow <empty|ok|password|check|stopped>`: 설정 '연결된 계정' 줄의 상태를 가짜 항목으로 그린다.
import { ACCOUNT_SITES } from '../../../../../packages/shared/src/account-sites';
import type { AccountItemInput } from '../accounts/accountStatus';

type Get = (key: string) => unknown;

export function readQaSettingsScroll(get: Get): boolean {
  return String(get('qaSettingsScroll')) === '1';
}

/** launch arg `-qaSettingsScrollY <pt>`: 연 뒤 그만큼 내린 정지 캡처. 양수가 아니면 0. */
export function readQaSettingsScrollY(get: Get): number {
  const n = Number(get('qaSettingsScrollY'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export const QA_ACCOUNTS_ROW_SCENES = ['empty', 'ok', 'password', 'check', 'stopped'] as const;
export type QaAccountsRowScene = (typeof QA_ACCOUNTS_ROW_SCENES)[number];

/** launch arg `-qaAccountsRow <이름>`을 읽는다. 정의된 장면이 아니면 null. */
export function readQaAccountsRow(get: Get): QaAccountsRowScene | null {
  const value = get('qaAccountsRow');
  if (typeof value !== 'string') return null;
  return (QA_ACCOUNTS_ROW_SCENES as readonly string[]).includes(value)
    ? (value as QaAccountsRowScene)
    : null;
}

export interface QaAccountsRowInput {
  items: AccountItemInput[];
  hints: Record<string, string>;
  stoppedAt: string | null;
  nowMs: number;
}

const QA_NOW = Date.parse('2026-12-08T05:30:00Z');
const QA_FUTURE = '2027-01-07T05:30:00Z';
const QA_STOPPED_AT = '2026-12-08T00:05:00Z';

const HY_ORIGIN = ACCOUNT_SITES.hanyang.origin;
const NAVER_ORIGIN = ACCOUNT_SITES.naver.origin;
const GOOGLE_ORIGIN = ACCOUNT_SITES.google.origin;

const QA_HINTS: Record<string, string> = {
  'qa-hy': 'ja••••24',
  'qa-naver': 'ja••••24',
  'qa-google': 'ja••••24',
};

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

/** 장면별 가짜 항목과 맥락을 만든다(실제 비밀번호·키·네트워크 호출 없음). */
export function qaAccountsRowInput(scene: QaAccountsRowScene): QaAccountsRowInput {
  switch (scene) {
    case 'empty':
      return { items: [], hints: {}, stoppedAt: null, nowMs: QA_NOW };
    case 'ok':
      return {
        items: [
          fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
          fakeItem('qa-naver', '네이버', NAVER_ORIGIN),
          fakeItem('qa-google', '구글', GOOGLE_ORIGIN),
        ],
        hints: QA_HINTS,
        stoppedAt: null,
        nowMs: QA_NOW,
      };
    case 'password':
      return {
        items: [
          fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
          fakeItem('qa-naver', '네이버', NAVER_ORIGIN, { locked: true }),
          fakeItem('qa-google', '구글', GOOGLE_ORIGIN),
        ],
        hints: QA_HINTS,
        stoppedAt: null,
        nowMs: QA_NOW,
      };
    case 'check':
      return {
        items: [
          fakeItem('qa-hy', '한양대 계정', HY_ORIGIN),
          fakeItem('qa-naver', '네이버', NAVER_ORIGIN),
          fakeItem('qa-google', '구글', GOOGLE_ORIGIN, { grantExpiresAt: undefined }),
        ],
        hints: QA_HINTS,
        stoppedAt: null,
        nowMs: QA_NOW,
      };
    case 'stopped':
      return {
        items: [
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
        hints: QA_HINTS,
        stoppedAt: QA_STOPPED_AT,
        nowMs: QA_NOW,
      };
  }
}
