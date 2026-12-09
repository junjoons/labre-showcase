import { dDay, seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import {
  ACCOUNT_SITES,
  accountSiteByOrigin,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { BTN_REENABLE } from './accountsCopy';

/** 앱의 VaultItemRecord에서 이 칸들만 쓴다. 암호문·감싼 키는 받지 않는다. */
export interface AccountItemInput {
  id: string;
  label: string;
  origins: string[];
  policy: 'auto' | 'ask';
  generation: number;
  grantExpiresAt?: string;
  locked: boolean;
}

export type AccountStatus = 'ok' | 'each' | 'check' | 'password';
export type StatusToneName = 'accent' | 'fill' | 'check' | 'changed';
export type SubTone = 'changed' | 'check' | 'secondary';
export type RowAction = { kind: 'reenable'; label: string } | { kind: 'badge' };

export const STATUS_LABEL: Record<AccountStatus, string> = {
  ok: '연결됨',
  each: '매번 확인',
  check: '확인 필요',
  password: '비밀번호 확인',
};

export const statusTone: Record<AccountStatus, StatusToneName> = {
  ok: 'accent',
  each: 'fill',
  check: 'check',
  password: 'changed',
};

export interface SiteInfo {
  siteKey: AccountSiteKey | 'custom';
  name: string;
  domain: string;
  origin: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 만료 시각이 아직 남았는가. 없거나 읽을 수 없거나 nowMs 이하이면 false */
export function grantActive(grantExpiresAt: string | undefined, nowMs: number): boolean {
  if (grantExpiresAt === undefined) return false;
  const t = Date.parse(grantExpiresAt);
  return Number.isFinite(t) && t > nowMs;
}

export function accountStatus(item: AccountItemInput, nowMs: number): AccountStatus {
  if (item.locked) return 'password';
  if (item.policy === 'ask') return 'each';
  return grantActive(item.grantExpiresAt, nowMs) ? 'ok' : 'check';
}

/** https://와 앞의 www.를 뗀 도메인 */
export function domainOfOrigin(origin: string): string {
  return origin.replace(/^https:\/\//, '').replace(/^www\./, '');
}

export function siteInfoOf(item: AccountItemInput): SiteInfo {
  const origin = item.origins[0] ?? '';
  const key = accountSiteByOrigin(origin);
  if (key) {
    const site = ACCOUNT_SITES[key];
    return { siteKey: key, name: site.label, domain: site.domain, origin: site.origin };
  }
  const domain = domainOfOrigin(origin);
  return { siteKey: 'custom', name: domain || item.label, domain, origin };
}

export function rowSub(
  item: AccountItemInput,
  site: SiteInfo,
  hint: string | undefined,
  nowMs: number,
): string {
  const status = accountStatus(item, nowMs);
  if (status === 'check') return '자동 로그인 허락이 끝났어요';
  if (status === 'password') return '비밀번호가 맞지 않아 멈췄어요';
  return hint ? `${site.domain} · ${hint}` : site.domain;
}

export function rowSubTone(status: AccountStatus): SubTone {
  if (status === 'password') return 'changed';
  if (status === 'check') return 'check';
  return 'secondary';
}

export function rowAction(status: AccountStatus): RowAction {
  return status === 'check' ? { kind: 'reenable', label: BTN_REENABLE } : { kind: 'badge' };
}

/** 서울 기준 'M월 D일' */
export function seoulMonthDay(ms: number): string {
  const [, m, d] = seoulYmd(new Date(ms)).split('-');
  return `${Number(m)}월 ${Number(d)}일`;
}

/** 서울 기준 'HH:mm' */
export function seoulHm(ms: number): string {
  const start = Date.parse(`${seoulYmd(new Date(ms))}T00:00:00+09:00`);
  const mins = Math.floor((ms - start) / 60_000);
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

/** 서울 기준 오늘 대비 일수 차이(어제 -1) */
export function seoulDayDiff(ms: number, nowMs: number): number {
  return dDay(seoulYmd(new Date(ms)), new Date(nowMs));
}
