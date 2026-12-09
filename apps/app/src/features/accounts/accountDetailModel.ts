import {
  ACCOUNT_SITES,
  type AccountSite,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import {
  accountStatus,
  domainOfOrigin,
  grantActive,
  seoulDayDiff,
  seoulHm,
  seoulMonthDay,
  type AccountItemInput,
  type AccountStatus,
} from './accountStatus';

export interface DetailInput {
  item: AccountItemInput | null;
  siteKey: AccountSiteKey | null;
  customOrigin?: string;
  hint?: string;
  lastUsedAt?: string;
  nowMs: number;
}

type Example = { title: string; say: string };

export interface ConnectDetail {
  mode: 'connect';
  name: string;
  domain: string;
  tasks?: string;
  examples: readonly Example[];
  loginHost: string;
  twoFactorNote?: string;
}

export interface ConnectedDetail {
  mode: 'connected';
  name: string;
  domain: string;
  tasks?: string;
  status: AccountStatus;
  statusLine?: string;
  passwordBand?: { title: string; body: string };
  idLine: { value: string };
  passwordLine: {
    value: string;
    accessibilityLabel: string;
    hideValueFromAccessibility: true;
    tone?: 'changed';
  };
  autoLogin: { title: string; on: boolean; sub: string; needsReenable: boolean; note: string };
  examples: readonly Example[];
  footer: string;
}

export type DetailView = ConnectDetail | ConnectedDetail;

const AUTO_TITLE = 'Labre가 알아서 로그인';
const PASSWORD_DOTS = '••••••••';

function target(siteKey: AccountSiteKey | null, origin: string | undefined) {
  const site: AccountSite | undefined = siteKey ? ACCOUNT_SITES[siteKey] : undefined;
  const domain = site ? site.domain : domainOfOrigin(origin ?? '');
  return {
    site,
    name: site ? site.label : domain,
    domain,
    origin: site ? site.origin : (origin ?? ''),
  };
}

function statusLine(
  status: AccountStatus,
  lastUsedAt: string | undefined,
  nowMs: number,
): string | undefined {
  if (status === 'password') return undefined;
  if (status === 'each') return '매번 확인 · 쓸 때마다 물어봐요';
  if (status === 'check') return '자동 로그인 허락이 끝났어요';
  const t = lastUsedAt === undefined ? NaN : Date.parse(lastUsedAt);
  if (!Number.isFinite(t)) return '연결됨';
  const diff = seoulDayDiff(t, nowMs);
  if (diff === 0) return `연결됨 · 오늘 ${seoulHm(t)}에 썼어요`;
  if (diff === -1) return `연결됨 · 어제 ${seoulHm(t)}에 썼어요`;
  return `연결됨 · ${seoulMonthDay(t)}에 썼어요`;
}

export function detailView(input: DetailInput): DetailView {
  const { item, nowMs } = input;
  const t = target(input.siteKey, input.customOrigin ?? item?.origins[0]);

  if (item === null) {
    return {
      mode: 'connect',
      name: t.name,
      domain: t.domain,
      // 시안 B2: 연결 전에는 '연결하면 …'으로 무엇을 얻는지 말한다.
      tasks: t.site?.tasks ? `연결하면 ${t.site.tasks}` : undefined,
      examples: t.site?.examples ?? [],
      loginHost: `${t.origin.replace(/^https:\/\//, '')}에서만 써요`,
      twoFactorNote: t.site?.twoFactorNote,
    };
  }

  const status = accountStatus(item, nowMs);
  const on = item.policy === 'auto';
  const active = grantActive(item.grantExpiresAt, nowMs);
  const needsReenable = on && !active;
  let autoSub: string;
  if (!on) autoSub = '꺼져 있어요 · 쓸 때마다 물어봐요';
  else if (active)
    autoSub = `${seoulMonthDay(Date.parse(item.grantExpiresAt!))}까지 · 앱을 열면 저절로 연장돼요`;
  else autoSub = '허락이 끝났어요 · 다시 켜면 돼요';

  return {
    mode: 'connected',
    name: t.name,
    domain: t.domain,
    tasks: t.site?.tasks,
    status,
    statusLine: statusLine(status, input.lastUsedAt, nowMs),
    passwordBand:
      status === 'password'
        ? {
            title: '비밀번호가 맞지 않아 멈췄어요',
            body: '사이트에서 비밀번호를 바꿨다면 새 비밀번호만 넣어 주세요. Labre는 틀린 비밀번호로 다시 시도하지 않아요.',
          }
        : undefined,
    idLine: { value: input.hint ? input.hint : '저장돼 있어요' },
    passwordLine:
      status === 'password'
        ? {
            value: '맞지 않았어요',
            accessibilityLabel: '비밀번호가 맞지 않았어요',
            hideValueFromAccessibility: true,
            tone: 'changed',
          }
        : {
            value: PASSWORD_DOTS,
            accessibilityLabel: '비밀번호 저장됨',
            hideValueFromAccessibility: true,
          },
    autoLogin: {
      title: AUTO_TITLE,
      on,
      sub: autoSub,
      needsReenable,
      note: on
        ? '끄면 Labre가 쓸 때마다 물어봐요. 끄는 건 Face ID 없이 바로 돼요.'
        : '켜면 Labre가 알아서 로그인해요. 켤 때 Face ID가 한 번 떠요.',
    },
    examples: t.site?.examples ?? [],
    footer: `로그인 주소 ${t.origin} · 이 주소에서만 써요`,
  };
}
